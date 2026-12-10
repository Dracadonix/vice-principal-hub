import { describe, it, expect } from 'vitest';
import { suggestCoverage, coverageCounts, needsCoverage, dutyAssignee } from '../../src/modules/staff/staffLogic.js';
import { evaluate } from '../../src/awareness/engine.js';

const staff = [
  { id: 'a', name: 'Ann', campus: 'idyllwild' }, { id: 'b', name: 'Ben', campus: 'idyllwild' },
  { id: 'c', name: 'Cal', campus: 'cottonwood' }, { id: 'd', name: 'Dee', campus: 'shared' },
];
const absences = [
  { id: 'x1', date: '2026-12-01', staffId: 'c', campus: 'idyllwild', slots: [{ when: 'AM', coveredBy: 'a' }, { when: 'PM', coveredBy: 'a' }] },
  { id: 'x2', date: '2026-12-08', staffId: 'c', campus: 'idyllwild', slots: [{ when: 'AM', coveredBy: 'b' }] },
  { id: 'x3', date: '2026-12-10', staffId: 'b', campus: 'idyllwild', slots: [{ when: 'All day', coveredBy: '' }] },
];

describe('coverage', () => {
  it('counts recent covers and suggests the least-used people at that campus', () => {
    expect(coverageCounts(absences, '2026-11-10')).toEqual({ a: 2, b: 1 });
    const s = suggestCoverage(staff, absences, '2026-12-10', 'idyllwild', '2026-11-10');
    expect(s.map((x) => x.id)).toEqual(['d', 'a']); // Ben is out, Cal is at Cottonwood
  });
  it('knows when coverage is still needed', () => {
    expect(needsCoverage(absences[2])).toBe(true);
    expect(needsCoverage({ ...absences[2], sub: 'Mr. Sub' })).toBe(false);
    expect(needsCoverage(absences[0])).toBe(false);
  });
  it('raises a briefing alert, never changes the absence', () => {
    const before = JSON.stringify(absences);
    const alerts = evaluate({ absences, staff }, { today: '2026-12-10', nowMin: 480 });
    const a = alerts.find((x) => x.rule === 'coverage-needed');
    expect(a.title).toContain('Ben is out today');
    expect(a.group).toBe('needsAttention');
    expect(JSON.stringify(absences)).toBe(before);
  });
});

describe('duty rotation', () => {
  const weekly = { days: ['mon', 'tue', 'wed', 'thu', 'fri'], rotation: ['a', 'b', 'd'], rotateEvery: 'week', startDate: '2026-12-07' };
  const daily = { ...weekly, rotateEvery: 'day', days: ['mon', 'wed', 'fri'] };
  it('rotates weekly', () => {
    expect(dutyAssignee(weekly, '2026-12-07')).toBe('a');
    expect(dutyAssignee(weekly, '2026-12-11')).toBe('a');
    expect(dutyAssignee(weekly, '2026-12-14')).toBe('b');
    expect(dutyAssignee(weekly, '2026-12-21')).toBe('d');
    expect(dutyAssignee(weekly, '2026-12-28')).toBe('a');
    expect(dutyAssignee(weekly, '2026-12-12')).toBeNull(); // Saturday
  });
  it('rotates by duty day', () => {
    expect(dutyAssignee(daily, '2026-12-07')).toBe('a');
    expect(dutyAssignee(daily, '2026-12-08')).toBeNull();
    expect(dutyAssignee(daily, '2026-12-09')).toBe('b');
    expect(dutyAssignee(daily, '2026-12-11')).toBe('d');
    expect(dutyAssignee(daily, '2026-12-14')).toBe('a');
  });
});

import { bookingConflicts, clashFor } from '../../src/modules/resources/booking.js';
describe('bookings', () => {
  const bs = [
    { id: '1', resourceId: 'lib', date: '2026-12-10', start: '09:00', end: '10:00', who: 'Ms. A', campus: 'idyllwild' },
    { id: '2', resourceId: 'lib', date: '2026-12-10', start: '09:30', end: '10:30', who: 'Mr. B', campus: 'idyllwild' },
    { id: '3', resourceId: 'lib', date: '2026-12-10', start: '10:30', end: '11:00', who: 'Mrs. C', campus: 'idyllwild' },
    { id: '4', resourceId: 'cart', date: '2026-12-10', start: '09:00', end: '10:00', who: 'Ms. D', campus: 'idyllwild' },
  ];
  it('finds double-bookings of the same thing only', () => {
    expect(bookingConflicts(bs).map(([a, b]) => [a.id, b.id])).toEqual([['1', '2']]);
    expect(clashFor({ resourceId: 'lib', date: '2026-12-10', start: '10:00', end: '10:30' }, bs).id).toBe('2');
    expect(clashFor({ resourceId: 'lib', date: '2026-12-10', start: '11:00', end: '12:00' }, bs)).toBeNull();
  });
  it('flags today’s double-booking in the briefing', () => {
    const alerts = evaluate({ bookings: bs, resources: [{ id: 'lib', name: 'Library' }] }, { today: '2026-12-10', nowMin: 480 });
    expect(alerts.find((a) => a.rule === 'double-booked').title).toBe('Library is double-booked today');
  });
});
