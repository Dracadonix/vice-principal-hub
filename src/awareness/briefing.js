// Daily briefing. A pure, read-only function: it looks at records and the
// current time and returns lists to display. It never saves or changes
// anything. (The full Proactive Assistance Engine with dismiss and snooze
// arrives in Milestone 3.)
import { addDays, toMinutes } from '../data/dates.js';
import { filterByView, campusForDate } from '../data/campus.js';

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

export function buildBriefing({ today, nowMin, view, tasks, commitments, pattern, overrides }) {
  const t = filterByView(view, tasks).filter((x) => x.status !== 'done');
  const c = filterByView(view, commitments).sort(byDateTime);
  const tomorrow = addDays(today, 1);
  const weekOut = addDays(today, 7);

  const needsAttention = [];
  for (const task of t) {
    if (task.dueDate && task.dueDate < today) {
      needsAttention.push({ kind: 'overdue', key: `overdue:${task.id}`, record: task, text: `Overdue: ${task.title}` });
    } else if (task.dueDate === today && task.priority === 'high') {
      needsAttention.push({ kind: 'due-today-high', key: `urgent:${task.id}`, record: task, text: `Due today: ${task.title}` });
    }
  }
  for (const [a, b] of findOverlaps(c.filter((x) => x.date >= today && x.date <= weekOut))) {
    needsAttention.push({ kind: 'overlap', key: `overlap:${a.id}:${b.id}`, record: a, text: `Overlap: "${a.title}" and "${b.title}"`, date: a.date });
  }

  const comingUp = [];
  for (const item of c.filter((x) => x.date === today)) {
    if (item.end && nowMin != null && toMinutes(item.end) <= nowMin) continue;
    comingUp.push({ kind: 'commitment', key: `c:${item.id}`, record: item, text: item.title });
  }
  for (const task of t) {
    if ((task.dueDate === today && task.priority !== 'high') || task.dueDate === tomorrow) {
      comingUp.push({ kind: 'due-soon', key: `due:${task.id}`, record: task, text: `${task.dueDate === today ? 'Due today' : 'Due tomorrow'}: ${task.title}` });
    }
  }

  const followUps = t
    .filter((x) => x.status === 'waiting')
    .sort((a, b) => (a.followUpDate || '9999').localeCompare(b.followUpDate || '9999'))
    .map((task) => ({
      kind: 'waiting',
      key: `wait:${task.id}`,
      record: task,
      due: task.followUpDate && task.followUpDate <= today,
      text: task.waitingOn ? `${task.title} (waiting on ${task.waitingOn})` : task.title,
    }));

  const lookingAhead = [];
  const tomorrowCampus = campusForDate(tomorrow, pattern, overrides);
  const todayCampus = campusForDate(today, pattern, overrides);
  if (tomorrowCampus !== todayCampus && tomorrowCampus !== 'off') {
    lookingAhead.push({ kind: 'campus-change', key: `campus:${tomorrow}`, text: `Tomorrow you're at ${labelFor(tomorrowCampus)}` });
  }
  if ((overrides || []).some((o) => o.date === tomorrow)) {
    lookingAhead.push({ kind: 'override', key: `override:${tomorrow}`, text: 'Tomorrow has a one-day campus change' });
  }
  for (const item of c.filter((x) => x.date > today && x.date <= weekOut)) {
    lookingAhead.push({ kind: 'upcoming', key: `c:${item.id}`, record: item, text: item.title, date: item.date });
  }

  return { needsAttention, comingUp, followUps, lookingAhead };
}

function labelFor(c) {
  return { cottonwood: 'Cottonwood', idyllwild: 'Idyllwild', offsite: 'an off-site day' }[c] || c;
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
