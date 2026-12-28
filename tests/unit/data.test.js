import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../../src/data/db.js';
import { saveTask, saveCommitment, setDayOverride, getMeta, saveBellSchedule, saveWalkthrough, createTaskFromWalkthrough, deleteTask, deleteWalkthrough, saveDayReset, closeDay, reopenDay } from '../../src/data/repo.js';
import { MESSAGES, CATEGORIES } from '../../src/modules/perspective/messages.js';
import { seedIfEmpty } from '../../src/data/seed.js';
import { buildBackup, validateBackup, restoreBackup } from '../../src/backup/backup.js';
import { messageForDate, toggleFavorite, loadPerspective, dailySet, setForThisOpen, _resetSessionForTests } from '../../src/modules/perspective/perspective.js';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('records', () => {
  it('saves with id and timestamps, and validates input', async () => {
    const t = await saveTask({ title: '  Call bus yard ', campus: 'cottonwood' });
    expect(t.id).toBeTruthy();
    expect(t.title).toBe('Call bus yard');
    expect(t.status).toBe('open');
    await expect(saveTask({ title: '', campus: 'cottonwood' })).rejects.toThrow();
    await expect(saveTask({ title: 'x', campus: 'district' })).rejects.toThrow();
    await expect(saveCommitment({ title: 'x', campus: 'shared', date: '2026-12-10', start: '10:00', end: '09:00' })).rejects.toThrow();
  });
  it('editing keeps the original id and creation time', async () => {
    const t = await saveTask({ title: 'A', campus: 'shared' });
    const t2 = await saveTask({ ...t, title: 'B' });
    expect(t2.id).toBe(t.id);
    expect(t2.createdAt).toBe(t.createdAt);
    expect(await db.tasks.count()).toBe(1);
  });
  it('seeding runs once and never overwrites', async () => {
    await seedIfEmpty();
    const s = (await db.bellSchedules.toArray())[0];
    await saveBellSchedule({ ...s, name: 'Mine' });
    await db.meta.delete('weeklyPattern');
    await seedIfEmpty();
    expect(await db.bellSchedules.count()).toBe(12);
    expect((await db.bellSchedules.get(s.id)).name).toBe('Mine');
  });
  it('older devices get the new Wednesday schedules once, keeping their own edits', async () => {
    await seedIfEmpty();
    const wed = (await db.bellSchedules.toArray()).filter((s) => s.weekdays.includes('wed'));
    await db.bellSchedules.bulkDelete(wed.map((s) => s.id));
    await db.meta.put({ key: 'starterVersion', value: 1 }); // simulate an older device
    const mine = (await db.bellSchedules.toArray())[0];
    await saveBellSchedule({ ...mine, name: mine.name, periods: mine.periods.slice(0, 2) });
    await seedIfEmpty();
    expect(await db.bellSchedules.count()).toBe(12);
    expect((await db.bellSchedules.get(mine.id)).periods).toHaveLength(2);
    await seedIfEmpty();
    expect(await db.bellSchedules.count()).toBe(12);
  });
  it('a day override does not change the weekly pattern', async () => {
    await seedIfEmpty();
    const before = await getMeta('weeklyPattern');
    await setDayOverride('2026-12-14', 'cottonwood');
    expect(await getMeta('weeklyPattern')).toEqual(before);
  });
});

describe('backup and restore', () => {
  async function sample() {
    await seedIfEmpty();
    const c = await saveCommitment({ title: 'Staff meeting', campus: 'idyllwild', date: '2026-12-14', start: '15:00', end: '16:00' });
    await saveTask({ title: 'Prep agenda', campus: 'idyllwild', commitmentId: c.id });
    await saveTask({ title: 'Shared thing', campus: 'shared', status: 'waiting' });
    return c;
  }

  it('round-trips exactly with links intact (replace mode)', async () => {
    const c = await sample();
    const backup = JSON.parse(JSON.stringify(await buildBackup()));
    expect(validateBackup(backup).ok).toBe(true);
    await db.tasks.clear();
    await db.commitments.clear();
    await saveTask({ title: 'Should disappear', campus: 'cottonwood' });
    await restoreBackup(backup, 'replace');
    const tasks = await db.tasks.toArray();
    expect(tasks.map((t) => t.title).sort()).toEqual(['Prep agenda', 'Shared thing']);
    expect(tasks.find((t) => t.title === 'Prep agenda').commitmentId).toBe(c.id);
    expect((await db.commitments.get(c.id)).title).toBe('Staff meeting');
    expect(tasks.find((t) => t.title === 'Shared thing').campus).toBe('shared');
  });

  it('add mode never overwrites existing records', async () => {
    await sample();
    const backup = JSON.parse(JSON.stringify(await buildBackup()));
    const t = (await db.tasks.toArray())[0];
    await saveTask({ ...t, title: 'Edited after backup' });
    const extra = { ...backup.data.tasks[0], id: 'new-one', title: 'Only in backup' };
    backup.data.tasks.push(extra);
    const r = await restoreBackup(backup, 'add');
    expect((await db.tasks.get(t.id)).title).toBe('Edited after backup');
    expect(await db.tasks.get('new-one')).toBeTruthy();
    expect(r.skipped.length).toBeGreaterThan(0);
  });

  it('takes a safety copy before restoring, keeping the newest 3', async () => {
    await sample();
    const backup = JSON.parse(JSON.stringify(await buildBackup()));
    for (let i = 0; i < 4; i++) await restoreBackup(backup, 'replace');
    expect(await db.restorePoints.count()).toBe(3);
  });

  it('rejects invalid files and changes nothing', async () => {
    await sample();
    const good = JSON.parse(JSON.stringify(await buildBackup()));
    const bad = [
      null, [], { app: 'other' },
      { ...good, format: 99 },
      { ...good, schemaVersion: 999 },
      { ...good, data: { ...good.data, tasks: 'nope' } },
      { ...good, data: { ...good.data, tasks: [{ ...good.data.tasks[0], campus: 'district' }] } },
      { ...good, data: { ...good.data, tasks: [good.data.tasks[0], good.data.tasks[0]] } },
      { ...good, data: { ...good.data, commitments: [] } }, // broken link
      { ...good, data: { ...good.data, kindWords: [] } }, // unexpected section
    ];
    const before = JSON.stringify(await buildBackup().then((b) => b.data));
    for (const f of bad) {
      expect(validateBackup(f).ok).toBe(false);
      if (f && typeof f === 'object' && !Array.isArray(f)) await expect(restoreBackup(f, 'replace')).rejects.toThrow();
    }
    expect(JSON.stringify(await buildBackup().then((b) => b.data))).toBe(before);
    expect(await db.restorePoints.count()).toBe(0);
  });
});

describe('A Little Perspective', () => {
  it('shows the same message all day and a different one tomorrow', async () => {
    const a = await messageForDate('2026-12-10');
    const b = await messageForDate('2026-12-10');
    const c = await messageForDate('2026-12-11');
    expect(a.id).toBe(b.id);
    expect(c.id).not.toBe(a.id);
    expect((await loadPerspective()).history).toHaveLength(2);
  });
  it('toggles favorites', async () => {
    await toggleFavorite('hum-01');
    expect((await loadPerspective()).favorites).toEqual(['hum-01']);
    await toggleFavorite('hum-01');
    expect((await loadPerspective()).favorites).toEqual([]);
  });
});

describe('Perspective collection', () => {
  it('has plenty in every category, with no repeated ids or texts', () => {
    expect(new Set(MESSAGES.map((m) => m.id)).size).toBe(MESSAGES.length);
    expect(new Set(MESSAGES.map((m) => m.text.toLowerCase())).size).toBe(MESSAGES.length);
    for (const c of Object.keys(CATEGORIES)) expect(MESSAGES.filter((m) => m.category === c).length, c).toBeGreaterThanOrEqual(70);
    expect(MESSAGES.every((m) => CATEGORIES[m.category])).toBe(true);
  });
  it('does not repeat a message within 30 opens', async () => {
    const seen = [];
    for (let i = 0; i < 30; i++) {
      _resetSessionForTests();
      seen.push(...(await setForThisOpen('2026-12-10')).map((m) => m.id));
    }
    expect(new Set(seen).size).toBe(seen.length);
  });
});

describe('Perspective daily set', () => {
  it('gives one message per category, stable all day, with a note on each', async () => {
    const a = await dailySet('2026-12-10');
    expect(a).toHaveLength(Object.keys(CATEGORIES).length);
    expect(new Set(a.map((m) => m.category)).size).toBe(a.length);
    expect((await dailySet('2026-12-10')).map((m) => m.id)).toEqual(a.map((m) => m.id));
    const b = await dailySet('2026-12-11');
    expect(b.filter((m) => a.some((x) => x.id === m.id))).toHaveLength(0);
    expect(MESSAGES.every((m) => m.note || m.reflect)).toBe(true);
  });
});

describe('walkthroughs', () => {
  it('creates a linked follow-up task and keeps links tidy on delete', async () => {
    await expect(saveWalkthrough({ campus: 'shared', date: '2026-12-10' })).rejects.toThrow();
    const w = await saveWalkthrough({ campus: 'idyllwild', date: '2026-12-10', room: '12', followUps: 'Share the anchor chart idea' });
    const t = await createTaskFromWalkthrough(w.id);
    expect(t.walkthroughId).toBe(w.id);
    expect(t.campus).toBe('idyllwild');
    expect(t.description).toBe('Share the anchor chart idea');
    expect((await db.walkthroughs.get(w.id)).linkedTaskIds).toEqual([t.id]);
    // re-saving the walkthrough form keeps the link
    await saveWalkthrough({ ...w, positives: 'Great routines', linkedTaskIds: [] });
    expect((await db.walkthroughs.get(w.id)).linkedTaskIds).toEqual([t.id]);
    // backup round-trip keeps links valid
    const file = await buildBackup();
    expect(validateBackup(file).ok).toBe(true);
    await deleteTask(t.id);
    expect((await db.walkthroughs.get(w.id)).linkedTaskIds).toEqual([]);
    const t2 = await createTaskFromWalkthrough(w.id);
    await deleteWalkthrough(w.id);
    expect((await db.tasks.get(t2.id)).walkthroughId).toBeUndefined();
  });
});

describe('End-of-Day Reset', () => {
  it('saves, closes and reopens without touching tasks', async () => {
    const t = await saveTask({ title: 'Call back', campus: 'cottonwood' });
    const before = JSON.stringify(await db.tasks.toArray());
    await expect(saveDayReset('2026-12-10', { priorityTaskIds: ['a', 'b', 'c', 'd'] })).rejects.toThrow();
    await saveDayReset('2026-12-10', { thoughts: 'busy', priorityTaskIds: [t.id] });
    expect((await db.dayResets.get('2026-12-10')).closedAt).toBeUndefined();
    await closeDay('2026-12-10', { thoughts: 'done', priorityTaskIds: [t.id] });
    expect((await db.dayResets.get('2026-12-10')).closedAt).toBeTruthy();
    await reopenDay('2026-12-10');
    const r = await db.dayResets.get('2026-12-10');
    expect(r.closedAt).toBeUndefined();
    expect(r.thoughts).toBe('done');
    expect(JSON.stringify(await db.tasks.toArray())).toBe(before);
  });
});

describe('backup covers every module', () => {
  it('round-trips walkthrough links, check-ins and day resets', async () => {
    const { saveCheckIn } = await import('../../src/data/repo.js');
    const w = await saveWalkthrough({ campus: 'cottonwood', date: '2026-12-10', room: '3' });
    const t = await createTaskFromWalkthrough(w.id);
    await saveCheckIn({ campus: 'shared', date: '2026-12-10', happened: 'swing', feelings: ['mad'], studentName: 'nope' });
    await closeDay('2026-12-10', { thoughts: 'ok', priorityTaskIds: [t.id] });
    const file = await buildBackup();
    expect(validateBackup(file).ok).toBe(true);
    expect(file.data.checkIns[0].studentName).toBeUndefined();
    await db.walkthroughs.clear(); await db.tasks.clear(); await db.checkIns.clear(); await db.dayResets.clear();
    await restoreBackup(file, 'replace');
    expect((await db.walkthroughs.get(w.id)).linkedTaskIds).toEqual([t.id]);
    expect((await db.tasks.get(t.id)).walkthroughId).toBe(w.id);
    expect(await db.checkIns.count()).toBe(1);
    expect((await db.dayResets.get('2026-12-10')).priorityTaskIds).toEqual([t.id]);
    // a broken link is rejected
    const bad = JSON.parse(JSON.stringify(file));
    bad.data.tasks[0].walkthroughId = 'missing';
    expect(validateBackup(bad).ok).toBe(false);
  });
});

describe('tool records (schema v3)', () => {
  it('validates, backs up and checks links', async () => {
    const { saveIn } = await import('../../src/data/repo.js');
    await expect(saveIn('shoutOuts', { campus: 'shared', date: '2026-12-10', to: '', message: 'x' }, { date: true, required: ['to'] })).rejects.toThrow();
    await expect(saveIn('shoutOuts', { campus: 'nowhere', date: '2026-12-10', to: 'A', message: 'x' })).rejects.toThrow();
    const rb = await saveIn('runbooks', { campus: 'shared', title: 'Fire drill', steps: [{ id: 's1', text: 'Go' }] });
    await saveIn('drillLogs', { campus: 'idyllwild', date: '2026-12-10', runbookId: rb.id, durationSec: 300 }, { date: true });
    await saveIn('shoutOuts', { campus: 'cottonwood', date: '2026-12-10', to: 'Room 4', toType: 'class', message: 'Great job' }, { date: true });
    const file = await buildBackup();
    expect(file.schemaVersion).toBe(4);
    expect(validateBackup(file).ok).toBe(true);
    const bad = JSON.parse(JSON.stringify(file));
    bad.data.drillLogs[0].runbookId = 'gone';
    expect(validateBackup(bad).ok).toBe(false);
    // a version 2 backup (without the new sections) still restores
    const old = JSON.parse(JSON.stringify(file));
    old.schemaVersion = 2;
    for (const t of ['shoutOuts', 'runbooks', 'drillLogs', 'staff', 'absences', 'duties', 'resources', 'bookings', 'templates', 'rosters', 'meetings', 'wins']) delete old.data[t];
    expect(validateBackup(old).ok).toBe(true);
  });
});

describe('Perspective each open', () => {
  it('shows a fresh set each time the app opens, one per category', async () => {
    const { setForThisOpen, _resetSessionForTests } = await import('../../src/modules/perspective/perspective.js');
    _resetSessionForTests();
    const a = await setForThisOpen('2026-12-10');
    expect(new Set(a.map((m) => m.category)).size).toBe(8);
    expect(await setForThisOpen('2026-12-10')).toBe(a); // same while the app stays open
    _resetSessionForTests();
    const b = await setForThisOpen('2026-12-10');
    expect(b.filter((m) => a.some((x) => x.id === m.id))).toHaveLength(0);
  });
});
