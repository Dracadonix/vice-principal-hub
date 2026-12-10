import { describe, it, expect } from 'vitest';
import { mindfulDue, promptFor, PROMPTS } from '../../src/modules/mindful/mindful.js';

const at = (s) => new Date(s); // local time
describe('mindful moments', () => {
  it('shows at the top of the hour during school hours on weekdays', () => {
    expect(mindfulDue(at('2026-12-10T09:00:00'), {}, null)).toBe('2026-12-10T09');
    expect(mindfulDue(at('2026-12-10T09:07:00'), {}, null)).toBe('2026-12-10T09');
  });
  it('shows once per hour', () => {
    expect(mindfulDue(at('2026-12-10T09:03:00'), {}, '2026-12-10T09')).toBeNull();
  });
  it('stays quiet mid-hour, outside hours, on weekends, or when turned off', () => {
    expect(mindfulDue(at('2026-12-10T09:30:00'), {}, null)).toBeNull();
    expect(mindfulDue(at('2026-12-10T19:00:00'), {}, null)).toBeNull();
    expect(mindfulDue(at('2026-12-12T10:00:00'), {}, null)).toBeNull();
    expect(mindfulDue(at('2026-12-10T10:00:00'), { enabled: false }, null)).toBeNull();
  });
  it('picks a prompt deterministically', () => {
    expect(promptFor('2026-12-10T09')).toBe(promptFor('2026-12-10T09'));
    expect(PROMPTS).toContain(promptFor('x'));
  });
});

import { dueNudge } from '../../src/modules/mindful/mindful.js';
import { winForToday, isBusyDay } from '../../src/modules/wins/wins.js';

describe('nudges', () => {
  const ms = (s) => at(s).getTime();
  it('lunch, a moment for you, water and mindful each show at their time', () => {
    expect(dueNudge(at('2026-12-10T12:35:00'), {}, {}).type).toBe('lunch');
    expect(dueNudge(at('2026-12-10T14:40:00'), {}, {}).type).toBe('me');
    expect(dueNudge(at('2026-12-10T09:31:00'), {}, {}).type).toBe('water');
    expect(dueNudge(at('2026-12-10T11:30:00'), {}, {}).type).toBe('water');
    expect(dueNudge(at('2026-12-10T10:30:00'), { staff: { enabled: false } }, {})).toBeNull(); // water is every 2 hours
    expect(dueNudge(at('2026-12-10T10:02:00'), {}, {}).type).toBe('mindful');
  });
  it('shows each once and never piles up', () => {
    expect(dueNudge(at('2026-12-10T12:40:00'), {}, { shown: { lunch: '2026-12-10' } })).toBeNull();
    // something was shown 10 minutes ago, so wait
    expect(dueNudge(at('2026-12-10T12:35:00'), {}, { lastAt: ms('2026-12-10T12:25:00') })).toBeNull();
    expect(dueNudge(at('2026-12-10T12:50:00'), {}, { lastAt: ms('2026-12-10T12:25:00') }).type).toBe('lunch');
  });
  it('snoozed nudges come back on time, even inside the gap', () => {
    const st = { shown: { lunch: '2026-12-10' }, lastAt: ms('2026-12-10T12:30:00'), snooze: { type: 'lunch', at: ms('2026-12-10T12:45:00') } };
    expect(dueNudge(at('2026-12-10T12:40:00'), {}, st)).toBeNull();
    expect(dueNudge(at('2026-12-10T12:45:00'), {}, st).type).toBe('lunch');
  });
  it('respects settings and weekends', () => {
    expect(dueNudge(at('2026-12-12T12:35:00'), {}, {})).toBeNull();
    expect(dueNudge(at('2026-12-10T12:35:00'), { lunch: { enabled: false } }, {})).toBeNull();
    expect(dueNudge(at('2026-12-10T13:05:00'), { lunch: { time: '13:00' } }, {}).type).toBe('lunch');
  });
});

describe('wins jar', () => {
  const wins = [
    { id: 'a', date: '2026-11-01', text: 'old' }, { id: 'b', date: '2026-12-09', text: 'yesterday' }, { id: 'c', date: '2026-12-10', text: 'today' },
  ];
  it('brings back an older win, stable for the day', () => {
    expect(winForToday(wins, '2026-12-10').id).toBe('a');
    expect(winForToday([wins[2]], '2026-12-10')).toBeNull();
    expect(winForToday(wins.slice(1), '2026-12-10').id).toBe('b');
  });
  it('knows a busy day', () => {
    expect(isBusyDay({ needsAttention: [{ rule: 'overdue' }] })).toBe(true);
    expect(isBusyDay({ needsAttention: [{}, {}, {}] })).toBe(true);
    expect(isBusyDay({ needsAttention: [{}] })).toBe(false);
  });
});

describe('staff check-in nudge', () => {
  it('shows once a day at its time and can be turned off', () => {
    expect(dueNudge(at('2026-12-10T10:35:00'), {}, {}).type).toBe('staff');
    expect(dueNudge(at('2026-12-10T10:40:00'), {}, { shown: { staff: '2026-12-10' } })).toBeNull();
    expect(dueNudge(at('2026-12-10T10:35:00'), { staff: { enabled: false } }, {})).toBeNull();
  });
});
