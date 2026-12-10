// The data layer. Screens save and delete through these functions only,
// so every record gets consistent ids, timestamps and campus checks.
import { db } from './db.js';
import { RECORD_CAMPUSES } from './campus.js';
import { addDays } from './dates.js';
import { nextDue } from '../modules/tasks/repeat.js';

// Saves to the same record wait their turn, so two quick edits can't overwrite each other.
const queues = new Map();
export function serial(key, fn) {
  const prev = queues.get(key) || Promise.resolve();
  const next = prev.catch(() => {}).then(fn);
  queues.set(key, next);
  next.finally(() => { if (queues.get(key) === next) queues.delete(key); }).catch(() => {});
  return next;
}
const queued = (table, rec, fn) => (rec.id ? serial(`${table}:${rec.id}`, fn) : fn());

export function newId() {
  return crypto.randomUUID();
}

function stamp(record, existing) {
  const now = new Date().toISOString();
  return {
    ...record,
    id: record.id || newId(),
    createdAt: existing?.createdAt || record.createdAt || now,
    updatedAt: now,
  };
}

function checkCampus(record) {
  if (!RECORD_CAMPUSES.includes(record.campus)) {
    throw new Error('Please choose Cottonwood, Idyllwild or Shared.');
  }
}

function checkTitle(record) {
  if (!record.title || !String(record.title).trim()) {
    throw new Error('Please add a title.');
  }
}

export function saveTask(task) {
  return queued('tasks', task, () => saveTaskNow(task));
}
async function saveTaskNow(task) {
  checkTitle(task);
  checkCampus(task);
  const existing = task.id ? await db.tasks.get(task.id) : null;
  const rec = stamp({ status: 'open', priority: 'normal', ...task, title: task.title.trim() }, existing);
  if (rec.status === 'done' && !rec.completedAt) rec.completedAt = rec.updatedAt;
  if (rec.status !== 'done') delete rec.completedAt;
  await db.tasks.put(rec);
  return rec;
}

/**
 * Tick a task off. A repeating task moves to its next date and stays open;
 * any other task is marked done. Only ever runs because she ticked it.
 */
export async function completeTask(task, today) {
  if (task.repeat) {
    const next = nextDue(task, today);
    const shift = task.dueDate && task.followUpDate ? Math.round((Date.parse(next) - Date.parse(task.dueDate)) / 86400000) : 0;
    const rec = await saveTask({
      ...task,
      status: 'open',
      dueDate: next,
      followUpDate: task.followUpDate && shift ? addDays(task.followUpDate, shift) : task.followUpDate,
      repeatDay: task.repeatDay || Number((task.dueDate || today).slice(8)),
      lastDoneAt: new Date().toISOString(),
      timesDone: (task.timesDone || 0) + 1,
    });
    return { repeated: true, task: rec };
  }
  return { repeated: false, task: await saveTask({ ...task, status: 'done' }) };
}
export async function deleteTask(id) {
  await db.transaction('rw', db.tasks, db.walkthroughs, db.meetings, async () => {
    const t = await db.tasks.get(id);
    if (t?.meetingId) {
      const m = await db.meetings.get(t.meetingId);
      if (m) await db.meetings.put({ ...m, linkedTaskIds: (m.linkedTaskIds || []).filter((x) => x !== id) });
    }
    if (t?.walkthroughId) {
      const w = await db.walkthroughs.get(t.walkthroughId);
      if (w) await db.walkthroughs.put({ ...w, linkedTaskIds: (w.linkedTaskIds || []).filter((x) => x !== id) });
    }
    await db.tasks.delete(id);
  });
}

export function saveCommitment(c) {
  return queued('commitments', c, () => saveCommitmentNow(c));
}
async function saveCommitmentNow(c) {
  checkTitle(c);
  checkCampus(c);
  if (!c.date) throw new Error('Please choose a date.');
  if (c.start && c.end && c.end <= c.start) throw new Error('The end time must be after the start time.');
  const existing = c.id ? await db.commitments.get(c.id) : null;
  const rec = stamp({ ...c, title: c.title.trim() }, existing);
  await db.commitments.put(rec);
  return rec;
}

export async function deleteCommitment(id) {
  await db.transaction('rw', db.commitments, db.meta, async () => {
    const c = await db.commitments.get(id);
    if (c?.icsUid) {
      const row = await db.meta.get('icsDeletedUids');
      const list = new Set(row?.value || []);
      list.add(c.icsUid);
      await db.meta.put({ key: 'icsDeletedUids', value: [...list] });
    }
    await db.commitments.delete(id);
  });
}

export async function saveBellSchedule(s) {
  if (!['cottonwood', 'idyllwild'].includes(s.campus)) throw new Error('A bell schedule belongs to one campus.');
  for (const p of s.periods || []) {
    if (!p.name?.trim()) throw new Error('Every period needs a name.');
    if (!p.start || !p.end || p.end <= p.start) throw new Error(`Check the times for "${p.name}".`);
  }
  const existing = s.id ? await db.bellSchedules.get(s.id) : null;
  const rec = stamp(s, existing);
  rec.periods = [...(rec.periods || [])].sort((a, b) => a.start.localeCompare(b.start));
  await db.bellSchedules.put(rec);
  return rec;
}

export async function setDayOverride(date, campus, note = '') {
  await db.dayOverrides.put({ date, campus, note, updatedAt: new Date().toISOString() });
}

export async function clearDayOverride(date) {
  await db.dayOverrides.delete(date);
}

export async function getMeta(key, fallback = null) {
  const row = await db.meta.get(key);
  return row ? row.value : fallback;
}

export async function setMeta(key, value) {
  await db.meta.put({ key, value });
}

// ---- Alert responses (never touch the record the alert is about) ----
export async function respondToAlert(alert, status, minutes = 60) {
  if (!['dismissed', 'snoozed', 'resolved'].includes(status)) throw new Error('Unknown response.');
  const row = { key: alert.key, status, fingerprint: alert.fingerprint, at: new Date().toISOString() };
  if (status === 'snoozed') row.until = new Date(Date.now() + minutes * 60000).toISOString();
  await db.alertStates.put(row);
}

export async function clearAlertResponses() {
  await db.alertStates.clear();
}

// ---- Special days (sit on top of normal schedules; never change them) ----
export async function saveSpecialDay(d) {
  checkCampus(d);
  if (!d.date) throw new Error('Please choose a date.');
  if (!d.type) throw new Error('Please choose what kind of day it is.');
  if (d.scheduleMode === 'custom') {
    if (!d.periods?.length) throw new Error('Add at least one period for the custom schedule.');
    for (const p of d.periods) {
      if (!p.name?.trim()) throw new Error('Every period needs a name.');
      if (!p.start || !p.end || p.end <= p.start) throw new Error(`Check the times for "${p.name}".`);
    }
  }
  const existing = d.id ? await db.specialDays.get(d.id) : null;
  const rec = stamp({ ...d, title: (d.title || '').trim() }, existing);
  if (rec.scheduleMode !== 'custom') delete rec.periods;
  else rec.periods = [...rec.periods].sort((a, b) => a.start.localeCompare(b.start));
  await db.specialDays.put(rec);
  return rec;
}

export async function deleteSpecialDay(id) {
  await db.specialDays.delete(id);
}

// ---- Walkthroughs ----
export const WALKTHROUGH_AREAS = [
  ['routines', 'Classroom routines'],
  ['engagement', 'Student engagement'],
  ['clarity', 'Instructional clarity'],
  ['climate', 'Classroom climate'],
];
export const RATINGS = ['', 'Not observed', 'Emerging', 'Developing', 'Strong'];

export async function saveWalkthrough(w) {
  checkCampus(w);
  if (w.campus === 'shared') throw new Error('A walkthrough happens at one campus. Please choose Cottonwood or Idyllwild.');
  if (!w.date) throw new Error('Please choose a date.');
  const existing = w.id ? await db.walkthroughs.get(w.id) : null;
  const rec = stamp({ linkedTaskIds: [], ...w }, existing);
  rec.linkedTaskIds = existing?.linkedTaskIds || rec.linkedTaskIds || [];
  await db.walkthroughs.put(rec);
  return rec;
}

/**
 * Create a Circle Back task from a walkthrough, linked both ways, in one
 * transaction so the link can never be half-made.
 */
export async function createTaskFromWalkthrough(walkthroughId, overrides = {}) {
  return db.transaction('rw', db.walkthroughs, db.tasks, async () => {
    const w = await db.walkthroughs.get(walkthroughId);
    if (!w) throw new Error('Save the walkthrough first.');
    const task = stamp({
      title: overrides.title || `Follow up: walkthrough${w.room ? ` in Room ${w.room}` : ''}`,
      description: overrides.description ?? (w.followUps || ''),
      campus: w.campus,
      category: 'Staff',
      priority: 'normal',
      status: 'open',
      dueDate: overrides.dueDate || '',
      walkthroughId: w.id,
    });
    await db.tasks.put(task);
    await db.walkthroughs.put({ ...w, linkedTaskIds: [...(w.linkedTaskIds || []), task.id], updatedAt: new Date().toISOString() });
    return task;
  });
}

/** Delete a walkthrough; linked tasks stay but lose the link. */
export async function deleteWalkthrough(id) {
  await db.transaction('rw', db.walkthroughs, db.tasks, async () => {
    const tasks = await db.tasks.where('id').anyOf((await db.walkthroughs.get(id))?.linkedTaskIds || []).toArray();
    for (const t of tasks) { const { walkthroughId, ...rest } = t; await db.tasks.put(rest); }
    await db.walkthroughs.delete(id);
  });
}

// ---- End-of-Day Reset ----
/** Save the reset for a date. Priorities are task ids for tomorrow (at most 3). */
export async function saveDayReset(date, { thoughts = '', priorityTaskIds = [] } = {}) {
  if (priorityTaskIds.length > 3) throw new Error('Pick up to three priorities for tomorrow.');
  const existing = await db.dayResets.get(date);
  const rec = { ...(existing || {}), date, thoughts, priorityTaskIds, updatedAt: new Date().toISOString() };
  await db.dayResets.put(rec);
  return rec;
}
export async function closeDay(date, fields) {
  const rec = await saveDayReset(date, fields);
  rec.closedAt = new Date().toISOString();
  await db.dayResets.put(rec);
  return rec;
}
/** Reopen a closed day. Notes and priorities are kept. */
export async function reopenDay(date) {
  const rec = await db.dayResets.get(date);
  if (rec) { delete rec.closedAt; await db.dayResets.put(rec); }
}

// ---- Restorative Check-In ----
/** Save a check-in summary. Never stores student names. */
export async function saveCheckIn(c) {
  checkCampus(c);
  if (!c.date) throw new Error('A check-in needs a date.');
  const { studentName, name, ...rest } = c; // belt and braces: names are never kept
  const rec = stamp(rest, c.id ? await db.checkIns.get(c.id) : null);
  await db.checkIns.put(rec);
  return rec;
}
export async function deleteCheckIn(id) { await db.checkIns.delete(id); }

// ---- Shared save/delete for the extra tools (schema v3) ----
/**
 * Save a record to one of the tool tables.
 * opts.campus: require a valid campus. opts.date: require a date. opts.required: field names that must be filled.
 */
export function saveIn(table, rec, opts = {}) {
  return queued(table, rec, () => saveInNow(table, rec, opts));
}
async function saveInNow(table, rec, opts) {
  const { campus = true, date = false, required = [] } = opts;
  if (campus) checkCampus(rec);
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(rec.date || '')) throw new Error('Please choose a date.');
  for (const f of required) {
    const v = rec[f];
    if (v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length)) {
      throw new Error(`Please fill in ${opts.labels?.[f] || f}.`);
    }
  }
  const existing = rec.id ? await db.table(table).get(rec.id) : null;
  const out = stamp(rec, existing);
  await db.table(table).put(out);
  return out;
}
export async function removeFrom(table, id) { await db.table(table).delete(id); }

/** Turn a meeting action item into a Circle Back task linked both ways. */
export async function createTaskFromMeeting(meetingId, title) {
  return db.transaction('rw', db.meetings, db.tasks, async () => {
    const m = await db.meetings.get(meetingId);
    if (!m) throw new Error('Save the meeting first.');
    const task = stamp({ title: title.trim() || `Follow up: ${m.title}`, description: `From meeting: ${m.title}`, campus: m.campus, category: 'Other', priority: 'normal', status: 'open', meetingId: m.id });
    await db.tasks.put(task);
    await db.meetings.put({ ...m, linkedTaskIds: [...(m.linkedTaskIds || []), task.id], updatedAt: new Date().toISOString() });
    return task;
  });
}
