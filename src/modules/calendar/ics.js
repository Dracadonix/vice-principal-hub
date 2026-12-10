// Calendar files (.ics): read events exported from Google, Apple or Outlook,
// and write events so they can be added to a phone's calendar.
// Everything happens on the device; nothing is uploaded.
import { toISODate, addDays, parseISODate } from '../../data/dates.js';
import { nthWeekday } from '../../data/holidays.js';

// Outlook often writes Windows time zone names.
const WINDOWS_ZONES = {
  'Pacific Standard Time': 'America/Los_Angeles', 'Mountain Standard Time': 'America/Denver',
  'US Mountain Standard Time': 'America/Phoenix', 'Central Standard Time': 'America/Chicago',
  'Eastern Standard Time': 'America/New_York', 'Alaskan Standard Time': 'America/Anchorage',
  'Hawaiian Standard Time': 'Pacific/Honolulu', 'GMT Standard Time': 'Europe/London', UTC: 'UTC',
};

function unescapeText(v) {
  return v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
}
function escapeText(v) {
  return String(v || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

function tzOffsetMs(ts, tz) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(ts)).map((p) => [p.type, p.value]));
  return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second) - ts;
}

/** A wall-clock time in time zone `tz` as a real moment (Date). */
function zoned(y, mo, d, h, mi, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  try {
    let ts = guess - tzOffsetMs(guess, tz);
    ts = guess - tzOffsetMs(ts, tz); // second pass settles daylight-saving edges
    return new Date(ts);
  } catch {
    return new Date(y, mo - 1, d, h, mi); // unknown zone: treat as local time
  }
}

/** Parse an ICS date value into { date, time } in this device's local time. */
export function parseDateValue(value, params = {}) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, , z] = m;
  if (h === undefined || params.VALUE === 'DATE') return { date: `${y}-${mo}-${d}`, time: '' };
  let when;
  if (z) when = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi));
  else if (params.TZID) when = zoned(+y, +mo, +d, +h, +mi, WINDOWS_ZONES[params.TZID] || params.TZID.replace(/^\//, ''));
  else when = new Date(+y, +mo - 1, +d, +h, +mi); // "floating" time: same clock time everywhere
  return { date: toISODate(when), time: `${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}` };
}

function parseLine(line) {
  // NAME;PARAM=VALUE;PARAM2="VALUE":value  (a colon inside quotes is not the separator)
  let i = 0, inQ = false;
  for (; i < line.length; i++) {
    if (line[i] === '"') inQ = !inQ;
    else if (line[i] === ':' && !inQ) break;
  }
  const head = line.slice(0, i), value = line.slice(i + 1);
  const [name, ...ps] = head.split(';');
  const params = {};
  for (const p of ps) { const [k, v = ''] = p.split('='); params[k.toUpperCase()] = v.replace(/^"|"$/g, ''); }
  return { name: name.toUpperCase(), params, value };
}

/** Read the VEVENTs out of an .ics file's text. */
export function parseICS(text) {
  if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error("That doesn't look like a calendar (.ics) file.");
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const events = [];
  let cur = null, depth = 0;
  for (const raw of lines) {
    if (!raw.trim()) continue;
    const { name, params, value } = parseLine(raw);
    if (name === 'BEGIN' && value.toUpperCase() === 'VEVENT') { cur = { exdates: [] }; depth = 0; continue; }
    if (!cur) continue;
    if (name === 'BEGIN') { depth++; continue; } // e.g. VALARM inside the event
    if (name === 'END' && depth > 0) { depth--; continue; }
    if (name === 'END' && value.toUpperCase() === 'VEVENT') { events.push(cur); cur = null; continue; }
    if (depth > 0) continue;
    if (name === 'UID') cur.uid = value.trim();
    else if (name === 'SUMMARY') cur.title = unescapeText(value).trim();
    else if (name === 'LOCATION') cur.location = unescapeText(value).trim();
    else if (name === 'DESCRIPTION') cur.notes = unescapeText(value).trim();
    else if (name === 'STATUS') cur.status = value.trim().toUpperCase();
    else if (name === 'RRULE') cur.rrule = value.trim();
    else if (name === 'RECURRENCE-ID') cur.recurrenceId = parseDateValue(value, params);
    else if (name === 'DTSTART') { cur.start = parseDateValue(value, params); cur.startRaw = { value, params }; }
    else if (name === 'DTEND') cur.end = parseDateValue(value, params);
    else if (name === 'EXDATE') for (const v of value.split(',')) { const d = parseDateValue(v, params); if (d) cur.exdates.push(d.date); }
  }
  return events.filter((e) => e.start && e.status !== 'CANCELLED');
}

const DAY_CODES = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

/**
 * Dates of a repeating event between `from` and `to`. Handles the common
 * rules (daily, weekly on chosen days, monthly by date or "2nd Tuesday",
 * yearly) with INTERVAL, COUNT, UNTIL and EXDATE.
 */
export function expandDates(startDate, rrule, from, to, exdates = []) {
  const r = Object.fromEntries(rrule.split(';').map((p) => p.split('=')).map(([k, v]) => [k.toUpperCase(), v]));
  const interval = Math.max(1, Number(r.INTERVAL) || 1);
  const count = r.COUNT ? Number(r.COUNT) : Infinity;
  const until = r.UNTIL ? parseDateValue(r.UNTIL)?.date : null;
  const last = until && until < to ? until : to;
  const out = [];
  let made = 0;
  const take = (d) => {
    if (d < startDate) return true;
    if (until && d > until) return false;
    made++;
    if (made > count) return false;
    if (d >= from && d <= last && !exdates.includes(d)) out.push(d);
    return d <= last;
  };
  const start = parseISODate(startDate);
  const freq = r.FREQ;
  for (let i = 0, guard = 0; guard < 3000; i++, guard++) {
    if (freq === 'DAILY') { if (!take(addDays(startDate, i * interval))) break; }
    else if (freq === 'WEEKLY') {
      const days = (r.BYDAY ? r.BYDAY.split(',').map((c) => DAY_CODES[c.slice(-2)]) : [start.getDay()]).sort((a, b) => a - b);
      const weekStart = addDays(startDate, -start.getDay() + i * 7 * interval);
      let go = true;
      for (const wd of days) { if (!take(addDays(weekStart, wd))) { go = false; break; } }
      if (!go) break;
    } else if (freq === 'MONTHLY') {
      const y = start.getFullYear() + Math.floor((start.getMonth() + i * interval) / 12);
      const m = ((start.getMonth() + i * interval) % 12) + 1;
      let d;
      const by = r.BYDAY && /^(-?\d)([A-Z]{2})$/.exec(r.BYDAY);
      if (by) d = nthWeekday(y, m, DAY_CODES[by[2]], Number(by[1]));
      else {
        const day = Number(r.BYMONTHDAY) || start.getDate();
        if (day > new Date(y, m, 0).getDate()) { if (`${y}-${String(m).padStart(2, '0')}-01` > last) break; continue; }
        d = toISODate(new Date(y, m - 1, day));
      }
      if (d.slice(0, 7) !== `${y}-${String(m).padStart(2, '0')}`) continue; // e.g. no 5th Friday
      if (!take(d)) break;
    } else if (freq === 'YEARLY') {
      const y = start.getFullYear() + i * interval;
      if (start.getMonth() === 1 && start.getDate() === 29 && new Date(y, 1, 29).getMonth() !== 1) continue;
      if (!take(toISODate(new Date(y, start.getMonth(), start.getDate())))) break;
    } else {
      if (!take(startDate)) break;
      break;
    }
  }
  return out;
}

/**
 * Decide what to bring in. Skips past events, events already imported (by
 * UID), and events she deleted before. Returns records ready to save.
 */
export function planImport(events, { today, existing = [], deletedUids = [], campus = 'shared', horizonDays = 180 }) {
  const have = new Set(existing.map((c) => c.icsUid).filter(Boolean));
  const deleted = new Set(deletedUids);
  const to = addDays(today, horizonDays);
  const add = [];
  const skipped = { past: 0, duplicate: 0, deleted: 0 };
  for (const e of events) {
    if (e.recurrenceId) continue; // a moved single occurrence; the series covers it
    const baseUid = e.uid || `${e.title}|${e.start.date}|${e.start.time}`;
    const dates = e.rrule ? expandDates(e.start.date, e.rrule, e.start.date, to, e.exdates) : [e.start.date];
    if (e.rrule && !dates.some((d) => d >= today)) { skipped.past++; continue; }
    for (const date of dates) {
      const uid = e.rrule ? `${baseUid}#${date}` : baseUid;
      if (date < today) { skipped.past++; continue; }
      if (deleted.has(uid) || deleted.has(baseUid)) { skipped.deleted++; continue; }
      if (have.has(uid)) { skipped.duplicate++; continue; }
      have.add(uid);
      const sameDayEnd = e.end && e.end.date === e.start.date && e.end.time > e.start.time ? e.end.time : '';
      add.push({
        title: e.title || 'Untitled event', campus, date, start: e.start.time, end: e.start.time ? sameDayEnd : '',
        location: e.location || '', notes: e.notes || '', kind: 'event', icsUid: uid,
      });
    }
  }
  return { add, skipped };
}

const pad = (n) => String(n).padStart(2, '0');
function utcStamp(d) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}
function fold(line) {
  const out = [];
  while (line.length > 74) { out.push(line.slice(0, 74)); line = ' ' + line.slice(74); }
  out.push(line);
  return out.join('\r\n');
}

/** Write events as an .ics file. Times are written in UTC so any calendar app reads them correctly. */
export function buildICS(commitments, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AP Assistant//Calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const c of commitments) {
    lines.push('BEGIN:VEVENT', `UID:${c.icsUid || `${c.id}@ap-assistant`}`, `DTSTAMP:${utcStamp(now)}`);
    if (c.start) {
      const [y, m, d] = c.date.split('-').map(Number);
      const [sh, sm] = c.start.split(':').map(Number);
      const s = new Date(y, m - 1, d, sh, sm);
      const e = c.end ? new Date(y, m - 1, d, ...c.end.split(':').map(Number)) : new Date(s.getTime() + 60 * 60000);
      lines.push(`DTSTART:${utcStamp(s)}`, `DTEND:${utcStamp(e)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${c.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(c.date, 1).replace(/-/g, '')}`);
    }
    lines.push(`SUMMARY:${escapeText(c.title)}`);
    if (c.location) lines.push(`LOCATION:${escapeText(c.location)}`);
    if (c.notes) lines.push(`DESCRIPTION:${escapeText(c.notes)}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Save an .ics file to the device. On iPhone and iPad this offers "Add to Calendar". */
export function downloadICS(commitments, filename) {
  const blob = new Blob([buildICS(commitments)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
