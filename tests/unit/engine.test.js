import { describe, it, expect } from 'vitest';
import { evaluate, applyResponses, groupAlerts } from '../../src/awareness/engine.js';
import { DEFAULT_PATTERN } from '../../src/data/campus.js';

const today = '2026-12-10'; // Thursday (Cottonwood); tomorrow Friday
const deepFreeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v)); return Object.freeze(o); };

function base(extra = {}) {
  return deepFreeze({
    tasks: [
      { id: 't1', campus: 'idyllwild', title: 'Overdue report', status: 'open', dueDate: '2026-12-01' },
      { id: 't2', campus: 'cottonwood', title: 'Due tomorrow', status: 'open', dueDate: '2026-12-11' },
      { id: 't3', campus: 'shared', title: 'Maintenance', status: 'waiting', followUpDate: '2026-12-09', waitingOn: 'Facilities' },
      { id: 't4', campus: 'idyllwild', title: 'Done thing', status: 'done', dueDate: '2026-11-01' },
      { id: 't5', campus: 'cottonwood', title: 'High today', status: 'open', priority: 'high', dueDate: today },
    ],
    commitments: [
      { id: 'c1', campus: 'cottonwood', title: 'IEP meeting', date: today, start: '09:00', end: '10:00' },
      { id: 'c2', campus: 'cottonwood', title: 'Parent call', date: today, start: '09:30', end: '09:45' },
      { id: 'c3', campus: 'cottonwood', title: 'Staff meeting', date: '2026-12-14', start: '13:00', end: '14:00' },
      { id: 'c4', campus: 'idyllwild', title: 'Site council', date: '2026-12-14', start: '14:15', end: '15:00' },
      { id: 'c5', campus: 'shared', title: 'Winter program', date: '2026-12-16', start: '09:00', end: '10:00', kind: 'event' },
    ],
    specialDays: [{ id: 's1', campus: 'cottonwood', date: '2026-12-11', type: 'minimum', title: 'Minimum day', scheduleMode: 'wednesday' }],
    dayResets: [], walkthroughs: [], schedules: [], overrides: [], pattern: DEFAULT_PATTERN, lastBackupAt: '2026-12-09T00:00:00Z',
    ...extra,
  });
}
const run = (data = base(), nowMin = 8 * 60 + 40, prefs = {}) => evaluate(data, { today, nowMin }, prefs);
const keys = (alerts) => alerts.map((a) => a.key);

describe('awareness rules', () => {
  it('flags overdue tasks but never done ones', () => {
    expect(keys(run())).toContain('overdue:t1');
    expect(keys(run())).not.toContain('overdue:t4');
  });
  it('puts high-priority tasks due today in Needs attention', () => {
    expect(run().find((a) => a.key === 'due:t5').group).toBe('needsAttention');
  });
  it('warns when a commitment starts soon', () => {
    const a = run().find((x) => x.key === 'today:c1');
    expect(a.rule).toBe('starts-soon');
    expect(a.group).toBe('needsAttention');
    expect(run(base(), 7 * 60).find((x) => x.key === 'today:c1').group).toBe('comingUp');
  });
  it('detects overlapping appointments', () => {
    expect(keys(run())).toContain('overlap:c1:c2');
  });
  it('warns about too little travel time between campuses', () => {
    const a = run().find((x) => x.rule === 'tight-transition');
    expect(a.key).toBe('travel:c3:c4');
    expect(a.title).toContain('15 min');
    expect(keys(run(base(), 480, { travelMinutes: 10 }))).not.toContain('travel:c3:c4');
  });
  it('highlights tomorrow\'s special schedule', () => {
    const a = run().find((x) => x.key === 'special:s1');
    expect(a.group).toBe('lookingAhead');
    expect(a.severity).toBe(3);
  });
  it('reminds about approaching events', () => {
    expect(run().find((x) => x.key === 'ahead:c5').rule).toBe('approaching-event');
  });
  it('keeps follow-ups visible and marks due ones', () => {
    const a = run().find((x) => x.key === 'wait:t3');
    expect(a.group).toBe('followUps');
    expect(a.due).toBe(true);
  });
  it('surfaces lingering open tasks', () => {
    const data = base({ tasks: [{ id: 'old', campus: 'shared', title: 'Old one', status: 'open', createdAt: '2026-11-01T10:00:00Z' }] });
    expect(keys(run(data))).toContain('linger:old');
  });
  it('carries End-of-Day Reset priorities into the next day', () => {
    const data = base({ dayResets: [{ date: '2026-12-09', priorityTaskIds: ['t2', 't4'] }] });
    const ks = keys(run(data));
    expect(ks).toContain('priority:2026-12-09:t2');
    expect(ks).not.toContain('priority:2026-12-09:t4'); // done tasks drop off
  });
  it('suggests closing the day after the last bell', () => {
    const schedules = [{ id: 'b', campus: 'cottonwood', name: 'G', weekdays: ['thu'], periods: [{ name: 'A', start: '08:30', end: '15:11' }] }];
    expect(keys(run(base({ schedules }), 15 * 60 + 20))).toContain(`reset:${today}`);
    expect(keys(run(base({ schedules }), 14 * 60))).not.toContain(`reset:${today}`);
    expect(keys(run(base({ schedules, dayResets: [{ date: today }] }), 15 * 60 + 20))).toContain(`reset:${today}`); // a draft does not count
    expect(keys(run(base({ schedules, dayResets: [{ date: today, closedAt: 'x' }] }), 15 * 60 + 20))).not.toContain(`reset:${today}`);
  });
  it('reminds about backups', () => {
    expect(keys(run(base({ lastBackupAt: null })))).toContain('backup');
    expect(keys(run(base({ lastBackupAt: '2026-11-01T00:00:00Z' })))).toContain('backup');
    expect(keys(run())).not.toContain('backup');
  });
  it('respects turned-off categories', () => {
    const ks = keys(run(base(), 520, { categories: { commitments: false } }));
    expect(ks).not.toContain('overlap:c1:c2');
    expect(ks).toContain('overdue:t1');
  });
  it('never produces duplicate alerts', () => {
    const ks = keys(run());
    expect(new Set(ks).size).toBe(ks.length);
  });
  it('reads frozen data without changing it', () => {
    const data = base();
    const before = JSON.stringify(data);
    run(data);
    expect(JSON.stringify(data)).toBe(before);
  });
});

describe('responses: dismiss, snooze, resolve', () => {
  const now = '2026-12-10T17:00:00.000Z';
  const alerts = run();
  const overdue = alerts.find((a) => a.key === 'overdue:t1');

  it('dismiss hides until the facts change', () => {
    const states = [{ key: overdue.key, status: 'dismissed', fingerprint: overdue.fingerprint }];
    expect(keys(applyResponses(alerts, states, now).visible)).not.toContain(overdue.key);
    const changed = run(base({ tasks: [{ id: 't1', campus: 'idyllwild', title: 'Overdue report', status: 'open', dueDate: '2026-12-03' }] }));
    expect(keys(applyResponses(changed, states, now).visible)).toContain(overdue.key);
  });
  it('snooze hides until the time passes', () => {
    const states = [{ key: overdue.key, status: 'snoozed', fingerprint: overdue.fingerprint, until: '2026-12-10T18:00:00.000Z' }];
    expect(keys(applyResponses(alerts, states, now).visible)).not.toContain(overdue.key);
    expect(keys(applyResponses(alerts, states, '2026-12-10T18:01:00.000Z').visible)).toContain(overdue.key);
  });
  it('resolve hides and reports hidden items', () => {
    const states = [{ key: overdue.key, status: 'resolved', fingerprint: overdue.fingerprint }];
    const r = applyResponses(alerts, states, now);
    expect(keys(r.hidden)).toEqual([overdue.key]);
  });
});

describe('grouping', () => {
  it('filters by campus view and sorts by importance', () => {
    const g = groupAlerts(run(), 'cottonwood');
    expect(keys(g.needsAttention)).not.toContain('overdue:t1');
    expect(g.needsAttention[0].severity).toBe(3);
    expect(keys(groupAlerts(run(), 'idyllwild').needsAttention)).toContain('overdue:t1');
  });
});
