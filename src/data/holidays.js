// US public holidays and a few well-known observances, worked out offline
// from simple rules. Nothing is downloaded. School calendars can differ, so
// these are shown as reminders, never as "no school".
import { toISODate, parseISODate, addDays } from './dates.js';

const iso = (y, m, d) => toISODate(new Date(y, m - 1, d));

/** nth weekday of a month: n = 1..5, or -1 for the last one. weekday 0 = Sunday. */
export function nthWeekday(y, m, weekday, n) {
  if (n > 0) {
    const first = new Date(y, m - 1, 1).getDay();
    return iso(y, m, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7);
  }
  const lastDate = new Date(y, m, 0).getDate();
  const last = new Date(y, m - 1, lastDate).getDay();
  return iso(y, m, lastDate - ((last - weekday + 7) % 7));
}

/** Western (Gregorian) Easter Sunday, by the anonymous Gregorian algorithm. */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(y, month, day);
}

// kind: 'holiday' (federal) or 'observance' (well known, not a day off)
const RULES = [
  { name: "New Year's Day", kind: 'holiday', fixed: [1, 1] },
  { name: 'Martin Luther King Jr. Day', kind: 'holiday', nth: [1, 1, 3] },
  { name: "Valentine's Day", kind: 'observance', fixed: [2, 14] },
  { name: "Presidents' Day", kind: 'holiday', nth: [2, 1, 3] },
  { name: 'Good Friday', kind: 'observance', easter: -2 },
  { name: 'Easter', kind: 'observance', easter: 0 },
  { name: "Mother's Day", kind: 'observance', nth: [5, 0, 2] },
  { name: 'Memorial Day', kind: 'holiday', nth: [5, 1, -1] },
  { name: "Father's Day", kind: 'observance', nth: [6, 0, 3] },
  { name: 'Juneteenth', kind: 'holiday', fixed: [6, 19] },
  { name: 'Independence Day', kind: 'holiday', fixed: [7, 4] },
  { name: 'Labor Day', kind: 'holiday', nth: [9, 1, 1] },
  { name: "Columbus Day / Indigenous Peoples' Day", kind: 'holiday', nth: [10, 1, 2] },
  { name: 'Halloween', kind: 'observance', fixed: [10, 31] },
  { name: 'Veterans Day', kind: 'holiday', fixed: [11, 11] },
  { name: 'Thanksgiving', kind: 'holiday', nth: [11, 4, 4] },
  { name: "Christmas Eve", kind: 'observance', fixed: [12, 24] },
  { name: 'Christmas Day', kind: 'holiday', fixed: [12, 25] },
  { name: "New Year's Eve", kind: 'observance', fixed: [12, 31] },
];
// Left out on purpose: holidays whose dates follow lunar calendars or are
// announced each year (for example Lunar New Year, Diwali, Ramadan, Eid,
// Rosh Hashanah). Guessing them would sometimes be wrong.

const cache = new Map();
export function holidaysForYear(y) {
  if (cache.has(y)) return cache.get(y);
  const out = [];
  for (const r of RULES) {
    let date;
    if (r.fixed) date = iso(y, r.fixed[0], r.fixed[1]);
    else if (r.nth) date = nthWeekday(y, r.nth[0], r.nth[1], r.nth[2]);
    else date = addDays(easter(y), r.easter);
    out.push({ date, name: r.name, kind: r.kind });
    // Federal holidays on a weekend are observed on the nearest weekday.
    if (r.kind === 'holiday' && r.fixed) {
      const dow = parseISODate(date).getDay();
      if (dow === 6) out.push({ date: addDays(date, -1), name: `${r.name} (observed)`, kind: 'holiday' });
      if (dow === 0) out.push({ date: addDays(date, 1), name: `${r.name} (observed)`, kind: 'holiday' });
    }
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  cache.set(y, out);
  return out;
}

export function holidaysOn(date) {
  return holidaysForYear(Number(date.slice(0, 4))).filter((h) => h.date === date);
}

export function holidaysBetween(start, end) {
  const out = [];
  for (let y = Number(start.slice(0, 4)); y <= Number(end.slice(0, 4)); y++) {
    for (const h of holidaysForYear(y)) if (h.date >= start && h.date <= end) out.push(h);
  }
  return out;
}
