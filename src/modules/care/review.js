// Weekly review: a gentle look back at the last 7 days and ahead at the next 7. Read-only.
import { addDays, parseISODate } from '../../data/dates.js';
import { holidaysBetween } from '../../data/holidays.js';

/** Monday of the week that `iso` belongs to (Sunday counts with the week it ends). */
export function weekStart(iso) {
  const dow = parseISODate(iso).getDay();
  return addDays(iso, dow === 0 ? -6 : 1 - dow);
}

export function weekReview({ tasks = [], wins = [], commitments = [], checkIns = [] }, today, { holidays = true } = {}) {
  const from = addDays(today, -6), to = addDays(today, 7);
  const done = tasks.filter((t) => t.status === 'done' && (t.completedAt || '').slice(0, 10) >= from && (t.completedAt || '').slice(0, 10) <= today);
  const repeated = tasks.filter((t) => t.lastDoneAt && t.lastDoneAt.slice(0, 10) >= from && t.lastDoneAt.slice(0, 10) <= today);
  return {
    from, to,
    done: [...done, ...repeated],
    wins: wins.filter((w) => w.date >= from && w.date <= today),
    checkIns: checkIns.filter((c) => c.date >= from && c.date <= today).length,
    ahead: commitments.filter((c) => c.date > today && c.date <= to).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))),
    holidays: holidays ? holidaysBetween(addDays(today, 1), to) : [],
    openTasks: tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate > today && t.dueDate <= to),
  };
}

export const QUESTIONS = [
  ['wentWell', 'What went well this week?'],
  ['nextWeek', 'What is one thing that would make next week easier?'],
];
