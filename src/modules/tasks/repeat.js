// Repeating tasks: ticking one off moves it to its next date instead of
// finishing it for good. Pure functions, so they're easy to test.
import { addDays, parseISODate, toISODate } from '../../data/dates.js';

export const REPEATS = {
  '': 'Does not repeat',
  daily: 'Every day',
  weekdays: 'Every school day (Mon–Fri)',
  weekly: 'Every week',
  monthly: 'Every month',
};

export function repeatLabel(r) {
  return r ? REPEATS[r] || '' : '';
}

/** Same day next month, kept at the month's end when the day doesn't exist (Jan 31 → Feb 28). */
function addMonth(iso, anchorDay) {
  const d = parseISODate(iso);
  const y = d.getFullYear(), m = d.getMonth() + 1;
  const last = new Date(y, m + 1, 0).getDate();
  return toISODate(new Date(y, m, Math.min(anchorDay || d.getDate(), last)));
}

function step(iso, repeat, anchorDay) {
  if (repeat === 'daily') return addDays(iso, 1);
  if (repeat === 'weekly') return addDays(iso, 7);
  if (repeat === 'monthly') return addMonth(iso, anchorDay);
  if (repeat === 'weekdays') {
    let n = addDays(iso, 1);
    while ([0, 6].includes(parseISODate(n).getDay())) n = addDays(n, 1);
    return n;
  }
  return null;
}

/**
 * The next due date after ticking a repeating task on `today`.
 * Always lands after today, so a late tick doesn't leave it overdue.
 */
export function nextDue(task, today) {
  if (!task.repeat || !REPEATS[task.repeat]) return null;
  const base = task.dueDate || today;
  const anchor = task.repeatDay || parseISODate(base).getDate();
  let next = step(base, task.repeat, anchor);
  let guard = 0;
  while (next <= today && guard++ < 1000) next = step(next, task.repeat, anchor);
  return next;
}
