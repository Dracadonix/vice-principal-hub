import { describe, it, expect } from 'vitest';
import { dayTimes, inEvening, greetingFor, workDate, bedtimeSoon, halfHours } from '../../src/modules/care/daytimes.js';
import { promptFor, PROMPTS } from '../../src/modules/care/journal.js';
import { secondsLeft, clock } from '../../src/modules/care/focus.js';

const T = (h, m = 0) => h * 60 + m;

describe('morning, evening and bedtime', () => {
  const t = { morning: '06:30', evening: '17:00', bedtime: '00:30' };
  it('keeps older saved evening hours working', () => {
    expect(dayTimes({ eveningPrefs: { startHour: 18 } }).evening).toBe('18:00');
    expect(dayTimes({ eveningPrefs: { startHour: 0 } }).evening).toBe('');
    expect(dayTimes({}).evening).toBe('17:00');
    expect(dayTimes({ dayTimes: { morning: '07:00' } })).toMatchObject({ morning: '07:00', evening: '17:00' });
  });
  it('greets by her own times', () => {
    expect(greetingFor(T(6, 45), t)).toBe('Good morning');
    expect(greetingFor(T(13), t)).toBe('Good afternoon');
    expect(greetingFor(T(17, 30), t)).toBe('Good evening');
    expect(greetingFor(T(1), t)).toBe('Good evening');
  });
  it('evening lasts until the next morning, not midnight', () => {
    expect(inEvening(T(23), t)).toBe(true);
    expect(inEvening(T(2), t)).toBe(true);
    expect(inEvening(T(6, 30), t)).toBe(false);
    expect(inEvening(T(23), { ...t, evening: '' })).toBe(false);
  });
  it('after midnight it is still the day before', () => {
    expect(workDate('2026-12-11', T(0, 40), t)).toBe('2026-12-10');
    expect(workDate('2026-12-11', T(7), t)).toBe('2026-12-11');
  });
  it('the wind-down window works across midnight', () => {
    expect(bedtimeSoon(T(23, 50), t)).toBe(40);
    expect(bedtimeSoon(T(0, 20), t)).toBe(10);
    expect(bedtimeSoon(T(23, 30), t)).toBeNull();
    expect(bedtimeSoon(T(0, 31), t)).toBeNull();
    expect(bedtimeSoon(T(21, 30), { ...t, bedtime: '22:00' })).toBe(30);
    expect(bedtimeSoon(T(21, 30), { ...t, bedtime: '' })).toBeNull();
  });
  it('offers half-hour choices, including past midnight', () => {
    expect(halfHours(1380, 1470).map(([v]) => v)).toEqual(['23:00', '23:30', '00:00', '00:30']);
  });
});

describe('journal prompt and focus timer', () => {
  it('same prompt all day, different on other days, and "another one" moves along', () => {
    expect(promptFor('2026-12-10')).toBe(promptFor('2026-12-10'));
    expect(promptFor('2026-12-10', 1)).not.toBe(promptFor('2026-12-10'));
    expect(PROMPTS.length).toBeGreaterThanOrEqual(30);
  });
  it('counts from its end time and keeps a paused remainder', () => {
    expect(secondsLeft({ endAt: 10_000 }, 4_000)).toBe(6);
    expect(secondsLeft({ endAt: 10_000 }, 20_000)).toBe(0);
    expect(secondsLeft({ endAt: 10_000, pausedLeft: 90 }, 99_999)).toBe(90);
    expect(clock(1500)).toBe('25:00');
    expect(clock(65)).toBe('1:05');
  });
});
