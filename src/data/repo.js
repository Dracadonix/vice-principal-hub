// The data layer. Screens save and delete through these functions only,
// so every record gets consistent ids, timestamps and campus checks.
import { db } from './db.js';
import { RECORD_CAMPUSES } from './campus.js';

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

export async function saveTask(task) {
  checkTitle(task);
  checkCampus(task);
  const existing = task.id ? await db.tasks.get(task.id) : null;
  const rec = stamp({ status: 'open', priority: 'normal', ...task, title: task.title.trim() }, existing);
  if (rec.status === 'done' && !rec.completedAt) rec.completedAt = rec.updatedAt;
  if (rec.status !== 'done') delete rec.completedAt;
  await db.tasks.put(rec);
  return rec;
}

export async function deleteTask(id) {
  await db.tasks.delete(id);
}

export async function saveCommitment(c) {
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
  await db.commitments.delete(id);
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
