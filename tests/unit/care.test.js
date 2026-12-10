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

import { PALETTES, contrast, seasonFor, isBirthday } from '../../src/modules/care/looks.js';
import { weekReview, weekStart } from '../../src/modules/care/review.js';

describe('calm colour themes', () => {
  for (const [k, p] of Object.entries(PALETTES).filter(([, p]) => p.accent)) {
    it(`${p.label} text is readable (4.5:1) on cards, the page and soft highlights`, () => {
      expect(contrast(p.accent, '#ffffff'), `${k} on card`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.accent, p.bg), `${k} on page`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.accent, p.soft), `${k} on highlight`).toBeGreaterThanOrEqual(4.5);
      expect(contrast('#ffffff', p.accent), `white on ${k} buttons`).toBeGreaterThanOrEqual(4.5);
    });
  }
  it('contrast math matches known values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });
});

describe('seasons and birthday', () => {
  it('names the season for either hemisphere', () => {
    expect(seasonFor('2026-12-10')).toBe('winter');
    expect(seasonFor('2026-12-10', 'south')).toBe('summer');
    expect(seasonFor('2027-04-02')).toBe('spring');
    expect(seasonFor('2027-10-02', 'south')).toBe('spring');
  });
  it('celebrates on the day, and Feb 29 birthdays on Feb 28 in other years', () => {
    expect(isBirthday('2026-12-10', { month: 12, day: 10 })).toBe(true);
    expect(isBirthday('2026-12-11', { month: 12, day: 10 })).toBe(false);
    expect(isBirthday('2027-02-28', { month: 2, day: 29 })).toBe(true);
    expect(isBirthday('2028-02-28', { month: 2, day: 29 })).toBe(false);
    expect(isBirthday('2028-02-29', { month: 2, day: 29 })).toBe(true);
    expect(isBirthday('2026-12-10', null)).toBe(false);
  });
});

describe('weekly review', () => {
  it('looks back seven days and ahead seven', () => {
    const r = weekReview({
      tasks: [
        { id: 'a', title: 'Done Tue', status: 'done', completedAt: '2026-12-08T20:00:00Z' },
        { id: 'b', title: 'Done long ago', status: 'done', completedAt: '2026-11-01T20:00:00Z' },
        { id: 'c', title: 'Weekly sheet', status: 'open', repeat: 'weekly', lastDoneAt: '2026-12-10T18:00:00Z', dueDate: '2026-12-17' },
      ],
      wins: [{ id: 'w', text: 'Choir!', date: '2026-12-09' }],
      commitments: [{ id: 'k', title: 'Board', date: '2026-12-15' }, { id: 'old', title: 'Old', date: '2026-12-01' }],
    }, '2026-12-13');
    expect(r.done.map((t) => t.title)).toEqual(['Done Tue', 'Weekly sheet']);
    expect(r.wins).toHaveLength(1);
    expect(r.ahead.map((c) => c.title)).toEqual(['Board']);
    expect(r.openTasks.map((t) => t.title)).toEqual(['Weekly sheet']);
    expect(weekStart('2026-12-13')).toBe('2026-12-07');
    expect(weekStart('2026-12-10')).toBe('2026-12-07');
  });
});
