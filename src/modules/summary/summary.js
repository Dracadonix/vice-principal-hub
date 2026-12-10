// Weekly workload and campus summary. Pure: counts records, changes nothing.
import { addDays } from '../../data/dates.js';
import { needsCoverage } from '../staff/staffLogic.js';

export const COLUMNS = [['cottonwood', 'Cottonwood'], ['idyllwild', 'Idyllwild'], ['shared', 'Shared'], ['all', 'Total']];

const inWeek = (iso, mon) => !!iso && iso >= mon && iso <= addDays(mon, 6);

function countBy(list, campusOf = (r) => r.campus) {
  const out = { cottonwood: 0, idyllwild: 0, shared: 0, all: 0 };
  for (const r of list) { const c = campusOf(r); if (c in out) out[c]++; out.all++; }
  return out;
}

/**
 * @param data tables: tasks, commitments, walkthroughs, checkIns, shoutOuts, wins, absences, drillLogs, meetings, specialDays
 * @param monday ISO date of the week's Monday
 */
export function weeklySummary(data, monday, today) {
  const d = (k) => data[k] || [];
  const week = (k, field = 'date') => d(k).filter((r) => inWeek(r[field], monday));
  const nextMon = addDays(monday, 7);
  const rows = [
    ['Meetings and events', countBy(week('commitments'))],
    ['Tasks finished', countBy(d('tasks').filter((t) => t.status === 'done' && inWeek((t.completedAt || '').slice(0, 10), monday)))],
    ['Walkthroughs', countBy(week('walkthroughs'))],
    ['Check-ins with students', countBy(week('checkIns'))],
    ['Shout-outs', countBy(week('shoutOuts'))],
    ['Wins added', countBy(week('wins'))],
    ['Staff absences', countBy(week('absences'))],
    ['Drills run', countBy(week('drillLogs'))],
    ['Meetings prepped', countBy(week('meetings'))],
  ];
  const open = d('tasks').filter((t) => t.status !== 'done');
  const now = {
    open: countBy(open),
    overdue: countBy(open.filter((t) => t.dueDate && t.dueDate < today)),
    waiting: countBy(open.filter((t) => t.status === 'waiting')),
    uncovered: d('absences').filter((a) => a.date >= today && needsCoverage(a)).length,
  };
  const ahead = {
    commitments: countBy(d('commitments').filter((c) => inWeek(c.date, nextMon))),
    specialDays: d('specialDays').filter((s) => inWeek(s.date, nextMon)).sort((a, b) => a.date.localeCompare(b.date)),
    dueTasks: open.filter((t) => inWeek(t.dueDate, nextMon)).length,
  };
  return { rows, now, ahead };
}
