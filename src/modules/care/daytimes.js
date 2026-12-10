// Her day's shape: when mornings start, when evenings start, and an optional
// bedtime. Evenings last until the next morning, so after midnight it is
// still "last night" until her morning begins.
import { addDays, toMinutes, formatTime } from '../../data/dates.js';

export const DEFAULT_TIMES = { morning: '06:00', evening: '17:00', bedtime: '' };

/** Read her saved times (older versions only stored an evening hour). */
export function dayTimes(meta = {}) {
  if (meta.dayTimes) return { ...DEFAULT_TIMES, ...meta.dayTimes };
  const h = meta.eveningPrefs?.startHour;
  if (h === 0) return { ...DEFAULT_TIMES, evening: '' };
  if (typeof h === 'number') return { ...DEFAULT_TIMES, evening: `${String(h).padStart(2, '0')}:00` };
  return { ...DEFAULT_TIMES };
}

const m = (t) => (t ? toMinutes(t) : null);

/** Evening mode: from her evening time until her next morning. */
export function inEvening(nowMin, t) {
  const ev = m(t.evening), mo = m(t.morning) ?? 360;
  if (ev == null) return false;
  return nowMin >= ev || nowMin < mo;
}

export function greetingFor(nowMin, t) {
  const mo = m(t.morning) ?? 360;
  const ev = m(t.evening) ?? 1020;
  if (nowMin >= ev || nowMin < mo) return 'Good evening';
  return nowMin < 720 ? 'Good morning' : 'Good afternoon';
}

/** The work day she's in: after midnight but before her morning, it's still yesterday. */
export function workDate(today, nowMin, t) {
  return nowMin < (m(t.morning) ?? 360) ? addDays(today, -1) : today;
}

/** Minutes until bedtime when it's within `lead` minutes (works across midnight), else null. */
export function bedtimeSoon(nowMin, t, lead = 45) {
  const b = m(t.bedtime);
  if (b == null) return null;
  const until = (b - nowMin + 1440) % 1440;
  return until > 0 && until <= lead ? until : null;
}

/** Half-hour choices between two times (minutes; `to` may pass midnight). */
export function halfHours(from, to) {
  const out = [];
  for (let x = from; x <= to; x += 30) {
    const v = x % 1440;
    const hhmm = `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
    out.push([hhmm, formatTime(hhmm)]);
  }
  return out;
}
