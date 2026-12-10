// Bell schedule and calendar helpers. All read-only.
// (The alert rules live in engine.js.)
import { toMinutes } from '../data/dates.js';

function byDateTime(a, b) {
  return (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''));
}

/** Pairs of same-day commitments whose times overlap. */
export function findOverlaps(commitments) {
  const timed = commitments.filter((c) => c.start && c.end).sort(byDateTime);
  const pairs = [];
  for (let i = 0; i < timed.length; i++) {
    for (let j = i + 1; j < timed.length; j++) {
      const a = timed[i], b = timed[j];
      if (a.date !== b.date) break;
      if (toMinutes(b.start) < toMinutes(a.end)) pairs.push([a, b]);
    }
  }
  return pairs;
}


/** Current and next bell period for a schedule. */
export function bellStatus(schedule, nowMin) {
  if (!schedule?.periods?.length) return null;
  const periods = schedule.periods;
  const current = periods.find((p) => toMinutes(p.start) <= nowMin && nowMin < toMinutes(p.end)) || null;
  const next = periods.find((p) => toMinutes(p.start) > nowMin) || null;
  return {
    current,
    remaining: current ? toMinutes(current.end) - nowMin : null,
    next,
    untilNext: next ? toMinutes(next.start) - nowMin : null,
    beforeSchool: nowMin < toMinutes(periods[0].start),
    afterSchool: nowMin >= toMinutes(periods[periods.length - 1].end),
  };
}

/** Bell schedules that apply to a campus on a weekday ('mon'...'sun'). */
export function schedulesFor(schedules, campus, dayKey) {
  return (schedules || [])
    .filter((s) => s.campus === campus && (!s.weekdays?.length || s.weekdays.includes(dayKey)))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
}

/**
 * The next bell change across all grade groups today.
 * Returns { time, minutesAway, items: [{ group, label }] } or null.
 */
export function nextTransition(schedules, nowMin) {
  const events = [];
  for (const s of schedules || []) {
    const group = s.name.replace(/\s*\(Wednesday\)$/, '');
    s.periods.forEach((p, i) => {
      const start = toMinutes(p.start), end = toMinutes(p.end);
      if (start > nowMin) events.push({ t: start, group, label: `${p.name} starts` });
      const nextStartsAtEnd = s.periods[i + 1] && toMinutes(s.periods[i + 1].start) === end;
      if (end > nowMin && !nextStartsAtEnd) events.push({ t: end, group, label: i === s.periods.length - 1 ? 'Dismissal' : `${p.name} ends` });
    });
  }
  if (!events.length) return null;
  const t = Math.min(...events.map((e) => e.t));
  const items = events.filter((e) => e.t === t).map(({ group, label }) => ({ group, label }));
  const hh = String(Math.floor(t / 60)).padStart(2, '0'), mm = String(t % 60).padStart(2, '0');
  return { time: `${hh}:${mm}`, minutesAway: t - nowMin, items };
}
