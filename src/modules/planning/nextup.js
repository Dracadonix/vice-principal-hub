// "Next up" and countdowns for the Today screen. Read-only.
import { toMinutes, parseISODate } from '../../data/dates.js';

export function daysBetween(a, b) {
  return Math.round((parseISODate(b) - parseISODate(a)) / 86400000);
}

export function untilText(mins) {
  if (mins <= 0) return 'now';
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return `in ${h} hr${m ? ` ${m} min` : ''}`;
}

export function daysText(n) {
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
}

/**
 * The next thing coming: a timed event later today, else something due today,
 * else the next event on a later day. Returns null when nothing is coming.
 */
export function nextUp({ commitments = [], tasks = [] }, today, nowMin) {
  const laterToday = commitments
    .filter((c) => c.date === today && c.start && toMinutes(c.start) >= nowMin)
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  if (laterToday) {
    return { kind: 'event', item: laterToday, title: laterToday.title, start: laterToday.start, when: untilText(toMinutes(laterToday.start) - nowMin) };
  }
  const due = tasks
    .filter((t) => t.status !== 'done' && t.dueDate === today)
    .sort((a, b) => (a.priority === 'high' ? -1 : 0) - (b.priority === 'high' ? -1 : 0))[0];
  if (due) return { kind: 'task', item: due, title: due.title, when: 'due today' };
  const future = commitments
    .filter((c) => c.date > today)
    .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')))[0];
  if (future) return { kind: 'event', item: future, title: future.title, start: future.start, date: future.date, when: daysText(daysBetween(today, future.date)) };
  return null;
}

/** Up to `max` events she chose to count down to, soonest first. */
export function countdowns(commitments, today, max = 3) {
  return commitments
    .filter((c) => c.countdown && c.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, max)
    .map((c) => {
      const n = daysBetween(today, c.date);
      return { item: c, title: c.title, days: n, text: n === 0 ? 'today!' : n === 1 ? '1 day' : `${n} days` };
    });
}
