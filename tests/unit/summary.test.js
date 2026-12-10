import { describe, it, expect } from 'vitest';
import { weeklySummary } from '../../src/modules/summary/summary.js';

describe('weekly summary', () => {
  const data = {
    tasks: [
      { id: 't1', campus: 'cottonwood', status: 'done', completedAt: '2026-12-09T20:00:00Z' },
      { id: 't2', campus: 'idyllwild', status: 'open', dueDate: '2026-12-01' },
      { id: 't3', campus: 'shared', status: 'waiting' },
      { id: 't4', campus: 'idyllwild', status: 'open', dueDate: '2026-12-16' },
    ],
    commitments: [{ id: 'c1', campus: 'idyllwild', date: '2026-12-08' }, { id: 'c2', campus: 'cottonwood', date: '2026-12-15' }],
    walkthroughs: [{ id: 'w1', campus: 'idyllwild', date: '2026-12-07' }, { id: 'w2', campus: 'idyllwild', date: '2026-11-30' }],
    absences: [{ id: 'a1', campus: 'idyllwild', date: '2026-12-11', staffId: 's', slots: [] }],
    specialDays: [{ id: 'sd', campus: 'shared', date: '2026-12-18', title: 'Minimum day' }],
  };
  const s = weeklySummary(data, '2026-12-07', '2026-12-10');
  const row = (l) => s.rows.find((r) => r[0] === l)[1];
  it('counts the week by campus', () => {
    expect(row('Tasks finished')).toEqual({ cottonwood: 1, idyllwild: 0, shared: 0, all: 1 });
    expect(row('Walkthroughs').idyllwild).toBe(1);
    expect(row('Meetings and events').all).toBe(1);
  });
  it('shows what is open now and next week', () => {
    expect(s.now.open.all).toBe(3);
    expect(s.now.overdue.all).toBe(1);
    expect(s.now.waiting.shared).toBe(1);
    expect(s.now.uncovered).toBe(1);
    expect(s.ahead.commitments.cottonwood).toBe(1);
    expect(s.ahead.dueTasks).toBe(1);
    expect(s.ahead.specialDays[0].title).toBe('Minimum day');
  });
});
