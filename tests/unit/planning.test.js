import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../../src/data/db.js';
import { saveTask, saveCommitment, completeTask, deleteCommitment } from '../../src/data/repo.js';
import { nextDue } from '../../src/modules/tasks/repeat.js';
import { holidaysForYear, holidaysOn, easter, nthWeekday } from '../../src/data/holidays.js';
import { nextUp, countdowns } from '../../src/modules/planning/nextup.js';
import { parseICS, planImport, buildICS, expandDates, parseDateValue } from '../../src/modules/calendar/ics.js';
import { evaluate } from '../../src/awareness/engine.js';

beforeEach(async () => { await db.delete(); await db.open(); });

describe('repeating tasks', () => {
  it('moves to the next date instead of finishing', () => {
    expect(nextDue({ repeat: 'daily', dueDate: '2026-12-10' }, '2026-12-10')).toBe('2026-12-11');
    expect(nextDue({ repeat: 'weekly', dueDate: '2026-12-10' }, '2026-12-10')).toBe('2026-12-17');
    expect(nextDue({ repeat: 'weekdays', dueDate: '2026-12-11' }, '2026-12-11')).toBe('2026-12-14'); // Fri -> Mon
    expect(nextDue({ repeat: 'monthly', dueDate: '2027-01-31' }, '2027-01-31')).toBe('2027-02-28');
    expect(nextDue({ repeat: 'monthly', dueDate: '2027-02-28', repeatDay: 31 }, '2027-02-28')).toBe('2027-03-31');
    expect(nextDue({ repeat: '', dueDate: '2026-12-10' }, '2026-12-10')).toBeNull();
  });
  it('a late tick lands after today, never overdue', () => {
    expect(nextDue({ repeat: 'weekly', dueDate: '2026-11-19' }, '2026-12-10')).toBe('2026-12-17');
    expect(nextDue({ repeat: 'daily' }, '2026-12-10')).toBe('2026-12-11');
  });
  it('ticking keeps the task open with its new date; plain tasks are done', async () => {
    const t = await saveTask({ title: 'Lunch duty sheet', campus: 'shared', dueDate: '2026-12-10', followUpDate: '2026-12-12', repeat: 'weekly' });
    const r = await completeTask(t, '2026-12-10');
    expect(r.repeated).toBe(true);
    const saved = await db.tasks.get(t.id);
    expect(saved).toMatchObject({ status: 'open', dueDate: '2026-12-17', followUpDate: '2026-12-19', timesDone: 1 });
    const p = await saveTask({ title: 'One-off', campus: 'shared' });
    expect((await completeTask(p, '2026-12-10')).task.status).toBe('done');
  });
});

describe('US holidays (offline rules)', () => {
  it('works out fixed, nth-weekday and Easter-based dates', () => {
    expect(easter(2026)).toBe('2026-04-05');
    expect(easter(2027)).toBe('2027-03-28');
    expect(easter(2025)).toBe('2025-04-20');
    expect(nthWeekday(2026, 11, 4, 4)).toBe('2026-11-26'); // Thanksgiving
    expect(nthWeekday(2026, 5, 1, -1)).toBe('2026-05-25'); // Memorial Day
    const names = Object.fromEntries(holidaysForYear(2027).map((h) => [h.name, h.date]));
    expect(names['Martin Luther King Jr. Day']).toBe('2027-01-18');
    expect(names["Presidents' Day"]).toBe('2027-02-15');
    expect(names['Labor Day']).toBe('2027-09-06');
    expect(names["Mother's Day"]).toBe('2027-05-09');
    expect(names['Good Friday']).toBe('2027-03-26');
  });
  it('adds the observed weekday when a fixed holiday falls on a weekend', () => {
    expect(holidaysOn('2026-07-03').map((h) => h.name)).toContain('Independence Day (observed)'); // July 4 2026 is a Saturday
    expect(holidaysOn('2027-12-24').map((h) => h.name)).toContain('Christmas Day (observed)');
  });
  it('a holiday tomorrow shows up as an unusual day ahead, and can be switched off', () => {
    const on = evaluate({ holidays: true }, { today: '2026-11-25', nowMin: 600 });
    expect(on.find((a) => a.rule === 'holiday-tomorrow')?.title).toBe('Tomorrow: Thanksgiving');
    const off = evaluate({ holidays: false }, { today: '2026-11-25', nowMin: 600 });
    expect(off.find((a) => a.rule === 'holiday-tomorrow')).toBeUndefined();
  });
});

describe('Next up and countdowns', () => {
  const cs = [
    { id: 'a', title: 'IEP-free staff huddle', date: '2026-12-10', start: '14:45' },
    { id: 'b', title: 'Winter program', date: '2026-12-15', start: '09:00', countdown: true },
    { id: 'c', title: 'Winter break', date: '2026-12-21', countdown: true },
    { id: 'd', title: 'Old', date: '2026-12-01', countdown: true },
  ];
  it('shows the next event today with how long until it starts', () => {
    expect(nextUp({ commitments: cs }, '2026-12-10', 13 * 60 + 25)).toMatchObject({ title: 'IEP-free staff huddle', when: 'in 1 hr 20 min' });
  });
  it('falls back to something due today, then the next day with an event', () => {
    const tasks = [{ title: 'Send letters', dueDate: '2026-12-10', status: 'open' }];
    expect(nextUp({ commitments: cs, tasks }, '2026-12-10', 16 * 60)).toMatchObject({ kind: 'task', title: 'Send letters' });
    expect(nextUp({ commitments: cs, tasks: [] }, '2026-12-10', 16 * 60)).toMatchObject({ title: 'Winter program', when: 'in 5 days' });
    expect(nextUp({}, '2026-12-10', 600)).toBeNull();
  });
  it('counts down to up to three chosen events', () => {
    expect(countdowns(cs, '2026-12-10').map((c) => `${c.title}: ${c.text}`)).toEqual(['Winter program: 5 days', 'Winter break: 11 days']);
  });
});

const SAMPLE = [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Google Inc//Google Calendar 70.9054//EN',
  'BEGIN:VEVENT', 'UID:abc123@google.com', 'DTSTART:20261215T170000Z', 'DTEND:20261215T180000Z',
  'SUMMARY:Winter program\\, rehearsal', 'LOCATION:MPR', 'DESCRIPTION:Bring the\\nmic stand',
  'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'END:VALARM', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:allday@apple', 'DTSTART;VALUE=DATE:20261221', 'DTEND;VALUE=DATE:20261222', 'SUMMARY:Winter break begins', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:old@x', 'DTSTART:20261101T170000Z', 'SUMMARY:Long gone', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:cancel@x', 'DTSTART:20261216T170000Z', 'STATUS:CANCELLED', 'SUMMARY:Cancelled', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:outlook@x', 'DTSTART;TZID=Eastern Standard Time:20261217T120000', 'DTEND;TZID=Eastern Standard Time:20261217T130000',
  'SUMMARY:A very long title that goes on and on so that the line has to be folded across', ' two lines', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:weekly@x', 'DTSTART;TZID=America/Los_Angeles:20261201T074500', 'RRULE:FREQ=WEEKLY;BYDAY=TU;COUNT=6', 'EXDATE;TZID=America/Los_Angeles:20261222T074500', 'SUMMARY:Admin huddle', 'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

describe('calendar files (.ics)', () => {
  it('reads Google, Apple and Outlook style events in local (Pacific) time', () => {
    const ev = parseICS(SAMPLE);
    const g = ev.find((e) => e.uid === 'abc123@google.com');
    expect(g).toMatchObject({ title: 'Winter program, rehearsal', location: 'MPR', notes: 'Bring the\nmic stand', start: { date: '2026-12-15', time: '09:00' }, end: { time: '10:00' } });
    expect(ev.find((e) => e.uid === 'allday@apple').start).toEqual({ date: '2026-12-21', time: '' });
    const o = ev.find((e) => e.uid === 'outlook@x');
    expect(o.start).toEqual({ date: '2026-12-17', time: '09:00' }); // noon Eastern = 9 AM Pacific
    expect(o.title).toMatch(/folded acrosstwo lines$/);
    expect(ev.find((e) => e.uid === 'cancel@x')).toBeUndefined();
    expect(() => parseICS('hello')).toThrow(/calendar/);
  });
  it('expands repeating events, honoring COUNT and skipped dates', () => {
    expect(expandDates('2026-12-01', 'FREQ=WEEKLY;BYDAY=TU;COUNT=6', '2026-12-10', '2027-06-01', ['2026-12-22'])).toEqual(['2026-12-15', '2026-12-29', '2027-01-05']);
    expect(expandDates('2026-12-08', 'FREQ=MONTHLY;BYDAY=2TU', '2026-12-01', '2027-02-28')).toEqual(['2026-12-08', '2027-01-12', '2027-02-09']);
    expect(expandDates('2026-12-10', 'FREQ=DAILY;INTERVAL=2;UNTIL=20261216T000000Z', '2026-12-10', '2027-01-01')).toEqual(['2026-12-10', '2026-12-12', '2026-12-14']);
  });
  it('imports future events once; re-importing makes no copies; deleted ones stay deleted', async () => {
    const ev = parseICS(SAMPLE);
    const first = planImport(ev, { today: '2026-12-10', campus: 'shared' });
    expect(first.add.map((a) => a.title)).toEqual(expect.arrayContaining(['Winter program, rehearsal', 'Winter break begins', 'Admin huddle']));
    expect(first.skipped.past).toBeGreaterThanOrEqual(1);
    expect(first.add.filter((a) => a.title === 'Admin huddle').map((a) => a.date)).toEqual(['2026-12-15', '2026-12-29', '2027-01-05']);
    for (const r of first.add) await saveCommitment(r);
    const again = planImport(ev, { today: '2026-12-10', existing: await db.commitments.toArray() });
    expect(again.add).toEqual([]);
    expect(again.skipped.duplicate).toBe(first.add.length);
    const prog = (await db.commitments.toArray()).find((c) => c.icsUid === 'abc123@google.com');
    await deleteCommitment(prog.id);
    const deleted = (await db.meta.get('icsDeletedUids')).value;
    const third = planImport(ev, { today: '2026-12-10', existing: await db.commitments.toArray(), deletedUids: deleted });
    expect(third.add).toEqual([]);
    expect(third.skipped.deleted).toBe(1);
  });
  it('exports events that read back the same', () => {
    const out = buildICS([
      { id: '1', title: 'Staff meeting; bring notes, please', date: '2026-12-10', start: '14:45', end: '15:30', location: 'Library' },
      { id: '2', title: 'Winter break', date: '2026-12-21' },
    ], new Date('2026-12-10T12:00:00Z'));
    expect(out).toContain('\r\nDTSTART:20261210T224500Z\r\n'); // 2:45 PM Pacific
    expect(out).toContain('DTSTART;VALUE=DATE:20261221');
    const back = parseICS(out);
    expect(back[0]).toMatchObject({ title: 'Staff meeting; bring notes, please', start: { date: '2026-12-10', time: '14:45' }, end: { time: '15:30' }, location: 'Library' });
    expect(back[1].start).toEqual({ date: '2026-12-21', time: '' });
  });
  it('treats a time with no zone as the same clock time here', () => {
    expect(parseDateValue('20261210T080000')).toEqual({ date: '2026-12-10', time: '08:00' });
  });
});
