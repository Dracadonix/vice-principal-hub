import { describe, it, expect } from 'vitest';
import { buildBriefing, findOverlaps, bellStatus, schedulesFor, nextTransition } from '../../src/awareness/briefing.js';
import { DEFAULT_PATTERN } from '../../src/data/campus.js';

const today = '2026-12-09'; // Wednesday
const deepFreeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); };

const tasks = deepFreeze([
  { id: 't1', campus: 'idyllwild', title: 'Overdue report', status: 'open', dueDate: '2026-12-01' },
  { id: 't2', campus: 'cottonwood', title: 'Due tomorrow', status: 'open', dueDate: '2026-12-10' },
  { id: 't3', campus: 'shared', title: 'Waiting on maintenance', status: 'waiting', followUpDate: '2026-12-08', waitingOn: 'Facilities' },
  { id: 't4', campus: 'idyllwild', title: 'Done thing', status: 'done', dueDate: '2026-11-01' },
]);
const commitments = deepFreeze([
  { id: 'c1', campus: 'idyllwild', title: 'IEP meeting', date: today, start: '09:00', end: '10:00' },
  { id: 'c2', campus: 'idyllwild', title: 'Parent call', date: today, start: '09:30', end: '09:45' },
  { id: 'c3', campus: 'cottonwood', title: 'Assembly', date: '2026-12-11', start: '13:00', end: '14:00' },
]);

const run = (view, nowMin = 8 * 60) => buildBriefing({ today, nowMin, view, tasks, commitments, pattern: DEFAULT_PATTERN, overrides: [] });

describe('daily briefing', () => {
  it('flags overdue tasks and overlapping commitments', () => {
    const b = run('both');
    const keys = b.needsAttention.map((x) => x.key);
    expect(keys).toContain('overdue:t1');
    expect(keys).toContain('overlap:c1:c2');
    expect(keys).not.toContain('overdue:t4'); // done tasks never alert
  });
  it('lists due-soon tasks and today\'s commitments', () => {
    const b = run('both');
    expect(b.comingUp.map((x) => x.key)).toEqual(expect.arrayContaining(['c:c1', 'c:c2', 'due:t2']));
  });
  it('hides commitments that already ended', () => {
    expect(run('both', 11 * 60).comingUp.map((x) => x.key)).not.toContain('c:c1');
  });
  it('shows waiting tasks and marks follow-ups that are due', () => {
    const f = run('both').followUps;
    expect(f).toHaveLength(1);
    expect(f[0].due).toBe(true);
  });
  it('warns that tomorrow is a different campus', () => {
    expect(run('both').lookingAhead.map((x) => x.key)).toContain('campus:2026-12-10');
  });
  it('respects the campus view', () => {
    const b = run('cottonwood');
    expect(b.needsAttention.map((x) => x.key)).not.toContain('overdue:t1');
    expect(b.comingUp.map((x) => x.key)).toContain('due:t2');
    expect(b.followUps).toHaveLength(1); // shared task appears in both views
  });
  it('produces one alert per problem (no duplicates)', () => {
    const keys = Object.values(run('both')).flat().map((x) => x.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('never changes the records it reads (frozen input does not throw)', () => {
    expect(() => run('both')).not.toThrow();
  });
});

describe('overlaps and bell status', () => {
  it('detects only true overlaps', () => {
    expect(findOverlaps([
      { id: 'a', date: today, start: '09:00', end: '10:00' },
      { id: 'b', date: today, start: '10:00', end: '10:30' },
    ])).toHaveLength(0);
  });
  const schedule = { periods: [{ name: 'A', start: '08:00', end: '09:00' }, { name: 'B', start: '09:10', end: '10:00' }] };
  it('finds the current period and time left', () => {
    const s = bellStatus(schedule, 8 * 60 + 45);
    expect(s.current.name).toBe('A');
    expect(s.remaining).toBe(15);
    expect(s.next.name).toBe('B');
  });
  it('knows before and after school', () => {
    expect(bellStatus(schedule, 7 * 60).beforeSchool).toBe(true);
    expect(bellStatus(schedule, 11 * 60).afterSchool).toBe(true);
  });
});

describe('schedules for a day', () => {
  const list = [
    { id: '1', campus: 'idyllwild', name: 'Grades 3–5', order: 2, weekdays: ['mon', 'tue', 'thu', 'fri'] },
    { id: '2', campus: 'idyllwild', name: 'Grades 1–2', order: 1, weekdays: ['mon', 'tue', 'thu', 'fri'] },
    { id: '3', campus: 'idyllwild', name: 'Wednesday', weekdays: ['wed'] },
    { id: '4', campus: 'cottonwood', name: 'Grades 1–2', order: 1, weekdays: ['thu'] },
  ];
  it('filters by campus and weekday, in order', () => {
    expect(schedulesFor(list, 'idyllwild', 'mon').map((s) => s.id)).toEqual(['2', '1']);
    expect(schedulesFor(list, 'idyllwild', 'wed').map((s) => s.id)).toEqual(['3']);
    expect(schedulesFor(list, 'cottonwood', 'mon')).toHaveLength(0);
  });
});

describe('next transition', () => {
  const g12 = { name: 'Grades 1–2', periods: [{ name: 'Block 1', start: '08:30', end: '10:10' }, { name: 'Recess', start: '10:10', end: '10:30' }, { name: 'Block 2', start: '10:30', end: '12:00' }] };
  const ms = { name: 'Middle school', periods: [{ name: 'Period 1', start: '08:43', end: '09:39' }, { name: 'Period 2', start: '09:39', end: '10:35' }] };
  it('finds the soonest bell across groups', () => {
    const n = nextTransition([g12, ms], 9 * 60);
    expect(n.time).toBe('09:39');
    expect(n.minutesAway).toBe(39);
    expect(n.items).toEqual([{ group: 'Middle school', label: 'Period 2 starts' }]);
  });
  it('treats the last period end as dismissal and stops after school', () => {
    expect(nextTransition([ms], 10 * 60).items[0].label).toBe('Dismissal');
    expect(nextTransition([ms], 11 * 60)).toBeNull();
  });
});
