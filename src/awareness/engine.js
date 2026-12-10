// Proactive Assistance Engine (awareness only).
//
// evaluate() looks at saved records and the current time and returns a list
// of alerts. It is a pure function: it receives plain data, returns plain
// data, and has no way to save, change or delete anything. Her responses
// (dismiss, snooze, mark handled) are stored separately in alertStates and
// applied by applyResponses(), which is also read-only.
import { bookingConflicts } from '../modules/resources/booking.js';
import { addDays, toMinutes, weekdayKey } from '../data/dates.js';
import { visibleIn, campusForDate } from '../data/campus.js';
import { daySchedule, SPECIAL_TYPES } from '../data/schedule.js';
import { holidaysOn } from '../data/holidays.js';

export const DEFAULT_ALERT_PREFS = {
  commitmentLeadMin: 30,   // "starts soon" warning
  eventLookaheadDays: 7,   // how far Looking ahead reaches
  lingerDays: 14,          // open tasks with no date that have sat this long
  snoozeMinutes: 60,       // default snooze
  travelMinutes: 60,       // drive between campuses
  backupDays: 14,          // backup reminder
  maxAttention: 5,         // Needs attention shows this many before "show all"
  endOfDayReminder: true,
  categories: { tasks: true, commitments: true, schedule: true, followups: true, backup: true },
};

export const GROUPS = ['needsAttention', 'comingUp', 'followUps', 'lookingAhead'];

const fp = (...parts) => JSON.stringify(parts);
const byTime = (a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''));

function labelCampus(c) {
  return { cottonwood: 'Cottonwood', idyllwild: 'Idyllwild', offsite: 'an off-site day', off: 'a day off' }[c] || c;
}

/**
 * @param data { tasks, commitments, specialDays, dayResets, walkthroughs, schedules, overrides, pattern, lastBackupAt }
 * @param now  { today: 'YYYY-MM-DD', nowMin: minutes since midnight }
 * @param prefs alert preferences (merged with defaults)
 */
export function evaluate(data, now, prefs = {}) {
  const p = { ...DEFAULT_ALERT_PREFS, ...prefs, categories: { ...DEFAULT_ALERT_PREFS.categories, ...(prefs.categories || {}) } };
  const { today, nowMin } = now;
  const tomorrow = addDays(today, 1);
  const horizon = addDays(today, p.eventLookaheadDays);
  const tasks = data.tasks || [];
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const commitments = [...(data.commitments || [])].sort(byTime);
  const alerts = [];
  const add = (a) => alerts.push({ severity: 2, ...a });

  // ---- Tasks ----
  if (p.categories.tasks) {
    for (const t of openTasks) {
      const ref = { type: 'task', id: t.id };
      if (t.dueDate && t.dueDate < today) {
        add({ key: `overdue:${t.id}`, rule: 'overdue', category: 'tasks', group: 'needsAttention', severity: 3, title: `Overdue: ${t.title}`, date: t.dueDate, campus: t.campus, ref, fingerprint: fp(t.dueDate, t.status, t.title) });
      } else if (t.dueDate === today) {
        add({ key: `due:${t.id}`, rule: 'due-today', category: 'tasks', group: t.priority === 'high' ? 'needsAttention' : 'comingUp', severity: t.priority === 'high' ? 3 : 2, title: `Due today: ${t.title}`, date: t.dueDate, campus: t.campus, ref, fingerprint: fp(t.dueDate, t.priority, t.title) });
      } else if (t.dueDate === tomorrow) {
        add({ key: `due:${t.id}`, rule: 'due-tomorrow', category: 'tasks', group: 'lookingAhead', severity: 1, title: `Due tomorrow: ${t.title}`, date: t.dueDate, campus: t.campus, ref, fingerprint: fp(t.dueDate, t.title) });
      } else if (!t.dueDate && t.status === 'open' && t.createdAt && addDays(t.createdAt.slice(0, 10), p.lingerDays) <= today) {
        add({ key: `linger:${t.id}`, rule: 'lingering', category: 'followups', group: 'followUps', severity: 1, title: `Still open: ${t.title}`, detail: `Added ${p.lingerDays}+ days ago`, campus: t.campus, ref, fingerprint: fp(t.status, t.title) });
      }
    }
  }

  // ---- Follow-ups ----
  if (p.categories.followups) {
    for (const t of openTasks.filter((x) => x.status === 'waiting')) {
      const due = !t.followUpDate || t.followUpDate <= today;
      add({ key: `wait:${t.id}`, rule: due ? 'follow-up-due' : 'waiting', category: 'followups', group: 'followUps', severity: due && t.followUpDate ? 2 : 1, due: !!(t.followUpDate && t.followUpDate <= today), title: t.waitingOn ? `${t.title} (waiting on ${t.waitingOn})` : t.title, date: t.followUpDate, campus: t.campus, ref: { type: 'task', id: t.id }, fingerprint: fp(t.followUpDate, t.waitingOn, t.status) });
    }
    for (const w of data.walkthroughs || []) {
      if (w.followUps?.trim() && !(w.linkedTaskIds || []).length && w.date >= addDays(today, -14)) {
        add({ key: `wt-followup:${w.id}`, rule: 'walkthrough-followup', category: 'followups', group: 'followUps', severity: 1, title: `Walkthrough follow-up${w.room ? ` (Room ${w.room})` : ''} isn't a task yet`, date: w.date, campus: w.campus, ref: { type: 'walkthrough', id: w.id }, fingerprint: fp(w.followUps, (w.linkedTaskIds || []).length) });
      }
    }
  }

  // ---- Commitments ----
  if (p.categories.commitments) {
    for (const c of commitments) {
      const ref = { type: 'commitment', id: c.id };
      if (c.date === today) {
        if (c.end && toMinutes(c.end) <= nowMin) continue;
        const startsIn = c.start ? toMinutes(c.start) - nowMin : null;
        const soon = startsIn != null && startsIn >= 0 && startsIn <= p.commitmentLeadMin;
        add({ key: `today:${c.id}`, rule: soon ? 'starts-soon' : 'today', category: 'commitments', group: soon ? 'needsAttention' : 'comingUp', severity: soon ? 3 : 2, title: soon ? `Starts in ${startsIn} min: ${c.title}` : c.title, date: c.date, start: c.start, campus: c.campus, ref, fingerprint: fp(c.date, c.start, c.end, c.title, soon) });
      } else if (c.date > today && c.date <= horizon) {
        add({ key: `ahead:${c.id}`, rule: c.kind === 'event' ? 'approaching-event' : 'upcoming', category: 'commitments', group: 'lookingAhead', severity: c.kind === 'event' ? 2 : 1, title: c.title, date: c.date, start: c.start, campus: c.campus, ref, fingerprint: fp(c.date, c.start, c.title) });
      }
    }
    // Overlaps and tight campus transitions, today through the horizon.
    const timed = commitments.filter((c) => c.start && c.end && c.date >= today && c.date <= horizon);
    for (let i = 0; i < timed.length; i++) {
      for (let j = i + 1; j < timed.length && timed[j].date === timed[i].date; j++) {
        const a = timed[i], b = timed[j];
        if (toMinutes(b.start) < toMinutes(a.end)) {
          add({ key: `overlap:${a.id}:${b.id}`, rule: 'overlap', category: 'commitments', group: 'needsAttention', severity: 3, title: `Overlap: "${a.title}" and "${b.title}"`, date: a.date, start: a.start, campus: a.campus === b.campus ? a.campus : null, ref: { type: 'commitment', id: a.id }, fingerprint: fp(a.date, a.start, a.end, b.date, b.start, b.end) });
        } else if (j === i + 1) {
          const places = [a.campus, b.campus];
          const gap = toMinutes(b.start) - toMinutes(a.end);
          if (!places.includes('shared') && a.campus !== b.campus && gap < p.travelMinutes) {
            add({ key: `travel:${a.id}:${b.id}`, rule: 'tight-transition', category: 'commitments', group: 'needsAttention', severity: 3, title: `Only ${gap} min to get from ${labelCampus(a.campus)} to ${labelCampus(b.campus)}`, detail: `"${a.title}" then "${b.title}" (travel is about ${p.travelMinutes} min)`, date: a.date, start: a.end, campus: null, ref: { type: 'commitment', id: b.id }, fingerprint: fp(a.end, b.start, a.campus, b.campus, p.travelMinutes) });
          }
        }
      }
    }
  }

  // ---- Schedule: campus changes and special days ----
  if (p.categories.schedule) {
    const todayCampus = campusForDate(today, data.pattern, data.overrides);
    const tomorrowCampus = campusForDate(tomorrow, data.pattern, data.overrides);
    if (tomorrowCampus !== todayCampus && tomorrowCampus !== 'off') {
      add({ key: `campus:${tomorrow}`, rule: 'campus-change', category: 'schedule', group: 'lookingAhead', severity: 1, title: `Tomorrow you're at ${labelCampus(tomorrowCampus)}`, date: tomorrow, fingerprint: fp(tomorrowCampus) });
    }
    if ((data.overrides || []).some((o) => o.date === tomorrow)) {
      add({ key: `override:${tomorrow}`, rule: 'override-tomorrow', category: 'schedule', group: 'lookingAhead', severity: 2, title: 'Tomorrow has a one-day campus change', date: tomorrow, fingerprint: fp(tomorrowCampus) });
    }
    // Public holiday tomorrow (school calendars can differ, so it's a heads-up only)
    if (data.holidays !== false) {
      for (const h of holidaysOn(tomorrow).filter((x) => x.kind === 'holiday')) {
        add({ key: `holiday:${tomorrow}:${h.name}`, rule: 'holiday-tomorrow', category: 'schedule', group: 'lookingAhead', severity: 2, title: `Tomorrow: ${h.name}`, detail: 'Public holiday. Check your school calendar.', date: tomorrow, fingerprint: fp(h.name) });
      }
    }
    for (const d of data.specialDays || []) {
      const label = `${SPECIAL_TYPES[d.type] || 'Special day'}${d.title ? `: ${d.title}` : ''}`;
      if (d.date === today) {
        add({ key: `special:${d.id}`, rule: 'special-today', category: 'schedule', group: 'comingUp', severity: 2, title: `Today: ${label}`, date: d.date, start: d.start, campus: d.campus, ref: { type: 'special', id: d.id }, fingerprint: fp(d.date, d.type, d.title, d.scheduleMode, d.start) });
      } else if (d.date === tomorrow) {
        add({ key: `special:${d.id}`, rule: 'special-tomorrow', category: 'schedule', group: 'lookingAhead', severity: 3, title: `Tomorrow: ${label}`, date: d.date, start: d.start, campus: d.campus, ref: { type: 'special', id: d.id }, fingerprint: fp(d.date, d.type, d.title, d.scheduleMode, d.start) });
      } else if (d.date > tomorrow && d.date <= horizon) {
        add({ key: `special:${d.id}`, rule: 'special-ahead', category: 'schedule', group: 'lookingAhead', severity: 1, title: label, date: d.date, start: d.start, campus: d.campus, ref: { type: 'special', id: d.id }, fingerprint: fp(d.date, d.type, d.title, d.scheduleMode, d.start) });
      }
    }
  }

  // ---- Priorities from the last End-of-Day Reset ----
  const lastReset = [...(data.dayResets || [])].filter((r) => r.date < today).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (lastReset) {
    for (const id of lastReset.priorityTaskIds || []) {
      const t = tasks.find((x) => x.id === id);
      if (t && t.status !== 'done') {
        add({ key: `priority:${lastReset.date}:${id}`, rule: 'priority', category: 'tasks', group: 'comingUp', severity: 3, title: `Priority: ${t.title}`, campus: t.campus, ref: { type: 'task', id }, fingerprint: fp(t.title, t.status) });
      }
    }
  }
  if (p.endOfDayReminder && !(data.dayResets || []).some((r) => r.date === today && r.closedAt)) {
    const campus = campusForDate(today, data.pattern, data.overrides);
    const day = daySchedule(data.schedules, data.specialDays, campus, today);
    const lastBell = Math.max(0, ...day.schedules.map((s) => toMinutes(s.periods.at(-1)?.end || '00:00')));
    if (lastBell && nowMin >= lastBell && ['mon', 'tue', 'wed', 'thu', 'fri'].includes(weekdayKey(today))) {
      add({ key: `reset:${today}`, rule: 'end-of-day', category: 'tasks', group: 'comingUp', severity: 1, title: 'Close out your day with an End-of-Day Reset', ref: { type: 'reset', id: today }, fingerprint: fp(today) });
    }
  }

  // ---- Absences that still need coverage (today and tomorrow) ----
  if (p.categories.schedule) {
    const staffName = (id) => (data.staff || []).find((x) => x.id === id)?.name || 'A staff member';
    for (const a of data.absences || []) {
      if (a.date !== today && a.date !== tomorrow) continue;
      const open = !(a.sub && a.sub.trim()) && (!(a.slots || []).length || a.slots.some((x) => !x.coveredBy));
      if (!open) continue;
      add({ key: `coverage:${a.id}`, rule: 'coverage-needed', category: 'schedule', group: a.date === today ? 'needsAttention' : 'lookingAhead', severity: a.date === today ? 3 : 2,
        title: `Coverage needed: ${staffName(a.staffId)} is out${a.date === today ? ' today' : ' tomorrow'}`, date: a.date, campus: a.campus, ref: { type: 'absence', id: a.id },
        fingerprint: fp(a.date, a.sub, JSON.stringify(a.slots || [])) });
    }
  }

  // ---- Double-booked rooms, testing spaces or carts (today and tomorrow) ----
  if (p.categories.schedule) {
    const bookings = (data.bookings || []).filter((b) => b.date === today || b.date === tomorrow);
    const resName = (id) => (data.resources || []).find((r) => r.id === id)?.name || 'A room or cart';
    for (const [a, b] of bookingConflicts(bookings)) {
      add({ key: `booking:${a.id}:${b.id}`, rule: 'double-booked', category: 'schedule', group: a.date === today ? 'needsAttention' : 'lookingAhead', severity: 2,
        title: `${resName(a.resourceId)} is double-booked${a.date === today ? ' today' : ' tomorrow'}`, detail: `${a.who} and ${b.who}`, date: a.date, start: a.start, campus: a.campus, ref: { type: 'booking', id: a.id },
        fingerprint: fp(a.start, a.end, b.start, b.end) });
    }
  }

  // ---- Backups ----
  if (p.categories.backup) {
    const records = tasks.length + commitments.length + (data.walkthroughs || []).length;
    if (!data.lastBackupAt && records >= 5) {
      add({ key: 'backup', rule: 'backup', category: 'backup', group: 'needsAttention', severity: 1, title: "You haven't downloaded a backup yet", detail: 'Settings → Backup and restore', ref: { type: 'settings', id: 'backup' }, fingerprint: fp('never') });
    } else if (data.lastBackupAt && addDays(data.lastBackupAt.slice(0, 10), p.backupDays) <= today) {
      add({ key: 'backup', rule: 'backup', category: 'backup', group: 'needsAttention', severity: 1, title: `It's been ${p.backupDays}+ days since your last backup`, ref: { type: 'settings', id: 'backup' }, fingerprint: fp(data.lastBackupAt.slice(0, 10)) });
    }
  }

  // One alert per key (first wins), so a problem is never listed twice.
  const seen = new Set();
  return alerts.filter((a) => (seen.has(a.key) ? false : (seen.add(a.key), true)));
}

/**
 * Apply her responses. Read-only.
 * Dismissed / handled alerts stay hidden until the facts behind them change.
 * Snoozed alerts stay hidden until the snooze ends (or the facts change).
 */
export function applyResponses(alerts, states, nowISO) {
  const byKey = new Map((states || []).map((s) => [s.key, s]));
  const visible = [], hidden = [];
  for (const a of alerts) {
    const s = byKey.get(a.key);
    const same = s && s.fingerprint === a.fingerprint;
    const hide = same && (s.status === 'dismissed' || s.status === 'resolved' || (s.status === 'snoozed' && s.until > nowISO));
    (hide ? hidden : visible).push(a);
  }
  return { visible, hidden };
}

/** Filter by campus view and sort into the four briefing groups. */
export function groupAlerts(alerts, view) {
  const groups = Object.fromEntries(GROUPS.map((g) => [g, []]));
  for (const a of alerts) {
    if (a.campus && !visibleIn(view, { campus: a.campus })) continue;
    groups[a.group].push(a);
  }
  for (const g of GROUPS) {
    groups[g].sort((a, b) => b.severity - a.severity || ((a.date || '') + (a.start || '')).localeCompare((b.date || '') + (b.start || '')));
  }
  return groups;
}
