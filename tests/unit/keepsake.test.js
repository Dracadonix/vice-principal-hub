import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../../src/data/db.js';
import { saveTask } from '../../src/data/repo.js';
import { buildBackup, validateBackup, restoreBackup } from '../../src/backup/backup.js';
import { createPin, unlock, lock, hasPin, isUnlocked, changePin, eraseAndReset } from '../../src/keepsake/owner.js';
import {
  getPublication, isPublished, reveal, hide, saveMessage, setStatus, deleteMessage, listAll,
  revealedMessages, revealedPhotos, toggleFavorite, attribution, featuredForDay, addPhoto, photosFor, UNPUBLISHED, PUBLISHED,
} from '../../src/keepsake/store.js';
import { exportKeepsake, validateKeepsake, importKeepsake, parseCSV, formRowsToDrafts, importFormDrafts, mapColumns } from '../../src/keepsake/transfer.js';

const PIN = 'secret-123';

beforeEach(async () => {
  lock();
  await db.delete();
  await db.open();
});

async function owner() {
  if (await hasPin()) await unlock(PIN); else await createPin(PIN);
}
const approved = (extra = {}) => saveMessage({ text: 'You made school feel safe.', name: 'Ms. Fictional Rivera', nameDisplay: 'full', role: 'Teacher', consent: true, status: 'approved', ...extra });

describe('hidden by default', () => {
  it('starts UNPUBLISHED with nothing visible', async () => {
    expect((await getPublication()).state).toBe(UNPUBLISHED);
    expect(await isPublished()).toBe(false);
    expect(await revealedMessages()).toEqual([]);
  });

  it('stays hidden even with approved messages until the owner reveals', async () => {
    await owner();
    const m = await approved({ featured: true });
    await addPhoto(m.id, { bytes: new Uint8Array([1, 2, 3]).buffer, type: 'image/jpeg' });
    lock();
    expect(await revealedMessages()).toEqual([]);
    expect(await revealedPhotos(m.id)).toEqual([]);
    expect(await toggleFavorite(m.id)).toBe(false);
    expect((await db.keepsakes.get(m.id)).favorite).toBe(false);
    // Reopening the database (like a restart) does not reveal it.
    db.close(); await db.open();
    expect(await isPublished()).toBe(false);
  });

  it('owner actions refuse to run while locked', async () => {
    await expect(saveMessage({ text: 'x', nameDisplay: 'anonymous' })).rejects.toThrow(/Locked/);
    await expect(listAll()).rejects.toThrow(/Locked/);
    await expect(reveal('REVEAL')).rejects.toThrow(/Locked/);
    await expect(hide()).rejects.toThrow(/Locked/);
    await expect(revealedMessages({ preview: true })).rejects.toThrow(/Locked/);
    await expect(exportKeepsake()).rejects.toThrow(/Locked/);
    expect(await isPublished()).toBe(false);
  });

  it('reveal needs the typed confirmation', async () => {
    await owner();
    await expect(reveal('yes')).rejects.toThrow(/REVEAL/);
    expect(await isPublished()).toBe(false);
  });

  it('a garbage publication record still counts as hidden', async () => {
    await db.keepsakeState.put({ key: 'publication', state: 'published' });
    expect(await isPublished()).toBe(false);
    await db.keepsakeState.put({ key: 'publication', state: true });
    expect(await isPublished()).toBe(false);
  });
});

describe('owner PIN', () => {
  it('creates, rejects a wrong PIN, and changes it', async () => {
    await expect(createPin('123')).rejects.toThrow();
    await createPin(PIN);
    expect(isUnlocked()).toBe(true);
    await expect(createPin('another-pin')).rejects.toThrow(/already/);
    lock();
    await expect(unlock('wrong-pin')).rejects.toThrow(/match/);
    expect(isUnlocked()).toBe(false);
    await unlock(PIN);
    await changePin(PIN, 'new-pin-456');
    lock();
    await expect(unlock(PIN)).rejects.toThrow();
    await unlock('new-pin-456');
    const rec = await db.keepsakeState.get('ownerPin');
    expect(JSON.stringify(rec)).not.toContain('new-pin-456');
  });

  it('forgot PIN erases the collection and hides it', async () => {
    await owner();
    await approved();
    await reveal('REVEAL');
    lock();
    await expect(eraseAndReset('erase')).rejects.toThrow();
    await eraseAndReset('ERASE');
    expect(await db.keepsakes.count()).toBe(0);
    expect(await hasPin()).toBe(false);
    expect(await isPublished()).toBe(false);
  });
});

describe('messages', () => {
  it('approval requires permission; drafts are allowed without it', async () => {
    await owner();
    const d = await saveMessage({ text: 'Thank you', name: 'A Person', nameDisplay: 'full' });
    expect(d.status).toBe('draft');
    await expect(setStatus(d.id, 'approved')).rejects.toThrow(/permission/);
    await expect(saveMessage({ text: '  ', nameDisplay: 'anonymous' })).rejects.toThrow();
    await expect(saveMessage({ text: 'Hi', nameDisplay: 'full', name: '' })).rejects.toThrow(/name/);
  });

  it('after reveal only approved messages with permission show, without private fields', async () => {
    await owner();
    const a = await approved({ privateNote: 'PRIVATE-NOTE', nameDisplay: 'first' });
    await saveMessage({ text: 'Still a draft', nameDisplay: 'anonymous', consent: true });
    await saveMessage({ text: 'No consent draft', nameDisplay: 'anonymous' });
    await saveMessage({ text: 'Anonymous one', name: 'Hidden Name', nameDisplay: 'anonymous', consent: true, status: 'approved' });
    await reveal('REVEAL');
    lock();
    const seen = await revealedMessages();
    expect(seen.map((m) => m.text).sort()).toEqual(['Anonymous one', 'You made school feel safe.']);
    const json = JSON.stringify(seen);
    expect(json).not.toContain('PRIVATE-NOTE');
    expect(json).not.toContain('Hidden Name');
    expect(json).not.toContain('Rivera');
    expect(seen.find((m) => m.id === a.id).from).toBe('Ms.');
    expect(seen.find((m) => m.text === 'Anonymous one').from).toBe('Someone who appreciates you');
  });

  it('unpublishing a message removes it from her view', async () => {
    await owner();
    const a = await approved();
    await reveal('REVEAL');
    expect(await revealedMessages()).toHaveLength(1);
    await setStatus(a.id, 'draft');
    expect(await revealedMessages()).toHaveLength(0);
  });

  it('hiding again keeps every message and photo', async () => {
    await owner();
    const a = await approved();
    await addPhoto(a.id, { bytes: new Uint8Array([9]).buffer, type: 'image/png' });
    await reveal('REVEAL');
    await hide();
    expect(await isPublished()).toBe(false);
    expect(await revealedMessages()).toEqual([]);
    expect(await db.keepsakes.count()).toBe(1);
    expect(await db.keepsakePhotos.count()).toBe(1);
    await reveal('REVEAL');
    expect(await revealedMessages()).toHaveLength(1);
  });

  it('her favorite only changes the favorite flag', async () => {
    await owner();
    const a = await approved();
    await reveal('REVEAL');
    lock();
    expect(await toggleFavorite(a.id)).toBe(true);
    const after = await db.keepsakes.get(a.id);
    expect(after.favorite).toBe(true);
    expect({ ...after, favorite: false }).toEqual(a);
  });

  it('deleting a message removes its photos', async () => {
    await owner();
    const a = await approved();
    await addPhoto(a.id, { bytes: new Uint8Array([1]).buffer, type: 'image/jpeg' });
    await expect(addPhoto(a.id, { bytes: new Uint8Array([1]).buffer, type: 'text/plain' })).rejects.toThrow();
    await deleteMessage(a.id);
    expect(await db.keepsakePhotos.count()).toBe(0);
  });

  it('attribution follows the sender\'s choice', () => {
    expect(attribution({ name: 'Pat Example', nameDisplay: 'full' })).toBe('Pat Example');
    expect(attribution({ name: 'Pat Example', nameDisplay: 'first' })).toBe('Pat');
    expect(attribution({ name: 'Pat Example', nameDisplay: 'anonymous' })).toBe('Someone who appreciates you');
    expect(attribution({ name: '', nameDisplay: 'full' })).toBe('Someone who appreciates you');
  });

  it('featured message is steady for a day and only from featured ones', () => {
    const list = [{ id: 'a', featured: true }, { id: 'b', featured: false }, { id: 'c', featured: true }];
    expect(featuredForDay(list, '2026-12-10')).toBe(featuredForDay(list, '2026-12-10'));
    expect(['a', 'c']).toContain(featuredForDay(list, '2026-12-11').id);
    expect(featuredForDay([{ id: 'b' }], '2026-12-10')).toBeNull();
  });
});

describe('normal backups never touch it', () => {
  it('backups leave it out and restores cannot reveal, change or delete it', async () => {
    await owner();
    await approved();
    await saveTask({ title: 'A task', campus: 'shared' });
    const backup = await buildBackup();
    const text = JSON.stringify(backup);
    expect(text).not.toContain('keepsake');
    expect(text).not.toContain('You made school feel safe');
    expect(text).not.toContain('publication');

    await restoreBackup(backup, 'replace');
    expect(await db.keepsakes.count()).toBe(1);
    expect(await isPublished()).toBe(false);

    // A tampered backup that tries to sneak the collection in is rejected.
    const evil = structuredClone(backup);
    evil.data.keepsakes = [{ id: 'x', text: 'x', status: 'approved', consent: true }];
    evil.data.keepsakeState = [{ key: 'publication', state: PUBLISHED }];
    expect(validateBackup(evil).ok).toBe(false);
    await expect(restoreBackup(evil, 'replace')).rejects.toThrow();
    // Putting it in meta doesn't do anything either.
    const sneaky = structuredClone(backup);
    sneaky.data.meta.push({ key: 'publication', value: PUBLISHED });
    await restoreBackup(sneaky, 'add');
    expect(await isPublished()).toBe(false);

    // Restore points (safety copies) leave it out too.
    const points = await db.restorePoints.toArray();
    expect(JSON.stringify(points)).not.toContain('You made school feel safe');
  });
});

describe('private file (move between devices)', () => {
  it('round-trips messages and photos, never overwrites, never reveals', async () => {
    await owner();
    const a = await approved();
    await addPhoto(a.id, { bytes: new Uint8Array([7, 8, 9]).buffer, type: 'image/jpeg', name: 'card.jpg' });
    const file = JSON.parse(JSON.stringify(await exportKeepsake()));
    expect(validateKeepsake(file).ok).toBe(true);

    await db.delete(); await db.open();
    lock();
    await owner();
    await importKeepsake(file);
    expect(await db.keepsakes.count()).toBe(1);
    const ph = await photosFor(a.id);
    expect([...new Uint8Array(ph[0].bytes)]).toEqual([7, 8, 9]);
    expect(await isPublished()).toBe(false);

    // Edit locally, import again: the local edit stays.
    await saveMessage({ ...(await db.keepsakes.get(a.id)), text: 'Edited here' });
    const r = await importKeepsake(file);
    expect(r).toMatchObject({ added: 0, skipped: 1 });
    expect((await db.keepsakes.get(a.id)).text).toBe('Edited here');
  });

  it('rejects files that are not keepsake files or are broken', async () => {
    await owner();
    expect(validateKeepsake(await buildBackup()).ok).toBe(false);
    expect(validateKeepsake({ app: 'vice-principal-hub', kind: 'keepsake', format: 1, messages: [{ id: 'a', text: '' }], photos: [] }).ok).toBe(false);
    expect(validateKeepsake({ app: 'vice-principal-hub', kind: 'keepsake', format: 1, messages: [{ id: 'a', text: 'x' }], photos: [{ id: 'p', messageId: 'zzz', type: 'image/png', data: '' }] }).ok).toBe(false);
    await expect(importKeepsake({ nope: true })).rejects.toThrow();
    expect(await db.keepsakes.count()).toBe(0);
  });
});

describe('Google Form import', () => {
  const header = ['Timestamp', 'Your name (optional)', 'How should your name appear?', 'Your role', 'Campus', 'Your message to her', 'Is it okay to show this to her?', 'Anything I should know?'];
  const csv = [
    header.join(','),
    '12/3/2026 14:05:11,Pat Example,My name,Teacher,Cottonwood,"She always says ""good morning"" by name.\nEvery day.",Yes,',
    '12/4/2026 9:00:00,Sam Sample,First name only,Staff,Both,Thank you for everything,,please keep private',
    '12/5/2026 10:00:00,,Anonymous,Bus driver,Neither,You notice everyone,Yes,',
    '12/6/2026 10:00:00,Empty Message,My name,Friend,Neither,,Yes,',
  ].join('\r\n');

  it('parses quoted fields, doubled quotes and line breaks', () => {
    const rows = parseCSV(csv);
    expect(rows).toHaveLength(5);
    expect(rows[1][5]).toBe('She always says "good morning" by name.\nEvery day.');
  });

  it('maps the form questions', () => {
    const m = mapColumns(header);
    expect(m).toMatchObject({ timestamp: 0, name: 1, nameDisplay: 2, role: 3, campus: 4, text: 5, consent: 6, privateNote: 7 });
  });

  it('turns responses into drafts, respecting name and consent answers', () => {
    const { drafts, problems } = formRowsToDrafts(csv);
    expect(drafts).toHaveLength(3);
    expect(problems).toHaveLength(1);
    const [a, b, c] = drafts;
    expect(a).toMatchObject({ name: 'Pat Example', nameDisplay: 'full', role: 'Teacher', campus: 'cottonwood', consent: true, receivedOn: '2026-12-03', status: 'draft' });
    expect(b).toMatchObject({ nameDisplay: 'first', role: 'Staff', campus: 'both', consent: false, privateNote: 'please keep private' });
    expect(c).toMatchObject({ nameDisplay: 'anonymous', role: 'Other', consent: true });
    expect(c.privateNote).toContain('Bus driver');
  });

  it('imports as drafts only, and re-importing adds only new responses', async () => {
    await owner();
    const r1 = await importFormDrafts(formRowsToDrafts(csv).drafts);
    expect(r1).toEqual({ added: 3, skipped: 0 });
    const all = await listAll();
    expect(all.every((m) => m.status === 'draft')).toBe(true);
    await reveal('REVEAL');
    expect(await revealedMessages()).toEqual([]); // drafts stay private even after reveal
    const more = csv + '\r\n12/7/2026 8:00:00,New Person,My name,Family,Neither,Happy birthday,Yes,';
    const r2 = await importFormDrafts(formRowsToDrafts(more).drafts);
    expect(r2).toEqual({ added: 1, skipped: 3 });
  });

  it('rejects a file without a message column', () => {
    expect(formRowsToDrafts('a,b\n1,2').drafts).toHaveLength(0);
    expect(formRowsToDrafts('a,b\n1,2').problems[0]).toMatch(/message column/);
  });
});
