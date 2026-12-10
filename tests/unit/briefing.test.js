import { describe, it, expect } from 'vitest';
import { findOverlaps, bellStatus, schedulesFor, nextTransition } from '../../src/awareness/briefing.js';

const today = '2026-12-09';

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
