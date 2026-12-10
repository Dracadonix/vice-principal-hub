import { describe, it, expect } from 'vitest';
import { visibleIn, filterByView, campusForDate, DEFAULT_PATTERN } from '../../src/data/campus.js';

const records = Object.freeze([
  Object.freeze({ id: 'a', campus: 'cottonwood', title: 'CW' }),
  Object.freeze({ id: 'b', campus: 'idyllwild', title: 'IW' }),
  Object.freeze({ id: 'c', campus: 'shared', title: 'Both' }),
]);

describe('campus filtering', () => {
  it('Cottonwood view shows Cottonwood + Shared', () => {
    expect(filterByView('cottonwood', records).map((r) => r.id)).toEqual(['a', 'c']);
  });
  it('Idyllwild view shows Idyllwild + Shared', () => {
    expect(filterByView('idyllwild', records).map((r) => r.id)).toEqual(['b', 'c']);
  });
  it('Both view shows everything once (shared not duplicated)', () => {
    expect(filterByView('both', records).map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });
  it('switching views never changes records', () => {
    const before = JSON.stringify(records);
    for (const v of ['cottonwood', 'idyllwild', 'both', 'cottonwood']) filterByView(v, records);
    expect(JSON.stringify(records)).toBe(before);
  });
  it('rejects missing records', () => { expect(visibleIn('both', null)).toBe(false); });
});

describe('where she is each day', () => {
  // 2026-12-07 is a Monday
  it('follows the weekly pattern', () => {
    expect(campusForDate('2026-12-07', DEFAULT_PATTERN, [])).toBe('idyllwild'); // Mon
    expect(campusForDate('2026-12-09', DEFAULT_PATTERN, [])).toBe('idyllwild'); // Wed
    expect(campusForDate('2026-12-10', DEFAULT_PATTERN, [])).toBe('cottonwood'); // Thu
    expect(campusForDate('2026-12-11', DEFAULT_PATTERN, [])).toBe('cottonwood'); // Fri
    expect(campusForDate('2026-12-12', DEFAULT_PATTERN, [])).toBe('off'); // Sat
  });
  it('a one-day override wins for that date only', () => {
    const o = [{ date: '2026-12-07', campus: 'cottonwood' }];
    expect(campusForDate('2026-12-07', DEFAULT_PATTERN, o)).toBe('cottonwood');
    expect(campusForDate('2026-12-14', DEFAULT_PATTERN, o)).toBe('idyllwild');
    expect(DEFAULT_PATTERN.mon).toBe('idyllwild');
  });
});
