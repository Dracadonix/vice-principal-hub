// Backup, validation and restore.
// A backup is one JSON file. Restores are all-or-nothing (one database
// transaction) and always take a safety copy first.
import { db, BACKUP_TABLES, SCHEMA_VERSION, TABLE_SINCE } from '../data/db.js';
import { RECORD_CAMPUSES } from '../data/campus.js';

export const APP_ID = 'vice-principal-hub';
export const FORMAT_VERSION = 1;

const CAMPUS_TABLES = ['tasks', 'commitments', 'specialDays', 'walkthroughs'];
const V3_TABLES = ['shoutOuts', 'runbooks', 'drillLogs', 'staff', 'absences', 'duties', 'resources', 'bookings', 'templates', 'rosters', 'meetings', 'wins'];
const ID_TABLES = ['tasks', 'commitments', 'bellSchedules', 'specialDays', 'walkthroughs', 'checkIns', ...V3_TABLES];
const V3_CAMPUS = V3_TABLES.filter((t) => t !== 'templates');
const V3_DATED = ['shoutOuts', 'drillLogs', 'absences', 'bookings', 'meetings', 'wins'];
// [table, field, target table] — a link that must point at a record in the same backup.
const LINKS = [
  ['drillLogs', 'runbookId', 'runbooks'], ['absences', 'staffId', 'staff'], ['bookings', 'resourceId', 'resources'],
  ['tasks', 'meetingId', 'meetings'], ['meetings', 'commitmentId', 'commitments'],
];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

export async function buildBackup() {
  const data = {};
  for (const t of BACKUP_TABLES) data[t] = await db.table(t).toArray();
  const counts = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length]));
  return {
    app: APP_ID,
    format: FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    counts,
    data,
  };
}

/** Check a parsed backup file. Returns { ok, errors, counts }. Never writes. */
export function validateBackup(file) {
  const errors = [];
  const fail = (m) => { errors.push(m); return { ok: false, errors, counts: {} }; };
  if (!file || typeof file !== 'object' || Array.isArray(file)) return fail('This file is not an Assistant Principal Assistant backup.');
  if (file.app !== APP_ID) return fail('This file is not an Assistant Principal Assistant backup.');
  if (file.format !== FORMAT_VERSION) return fail(`This backup uses format ${file.format}, which this version of the app cannot read.`);
  if (typeof file.schemaVersion !== 'number' || file.schemaVersion > SCHEMA_VERSION) return fail('This backup came from a newer version of the app. Update the app first.');
  if (!file.data || typeof file.data !== 'object') return fail('The backup has no data section.');

  for (const t of BACKUP_TABLES) {
    const required = TABLE_SINCE[t] <= file.schemaVersion;
    if (file.data[t] === undefined && !required) continue;
    if (!Array.isArray(file.data[t])) errors.push(`Missing or broken section: ${t}.`);
  }
  for (const t of Object.keys(file.data)) {
    if (!BACKUP_TABLES.includes(t)) errors.push(`Unexpected section: ${t}.`);
  }
  if (errors.length) return { ok: false, errors, counts: {} };
  file = normalize(file);

  for (const t of ID_TABLES) {
    const seen = new Set();
    file.data[t].forEach((r, i) => {
      const where = `${t} #${i + 1}`;
      if (!r || typeof r !== 'object') return errors.push(`${where} is not a record.`);
      if (typeof r.id !== 'string' || !r.id) errors.push(`${where} has no id.`);
      else if (seen.has(r.id)) errors.push(`${where} repeats id ${r.id}.`);
      else seen.add(r.id);
    });
  }
  for (const t of CAMPUS_TABLES) {
    file.data[t].forEach((r, i) => {
      if (!RECORD_CAMPUSES.includes(r?.campus)) errors.push(`${t} #${i + 1} has an invalid campus.`);
      if (t !== 'walkthroughs' && (!r?.title || typeof r.title !== 'string')) errors.push(`${t} #${i + 1} has no title.`);
    });
  }
  file.data.tasks.forEach((r, i) => {
    if (!['open', 'waiting', 'done'].includes(r.status)) errors.push(`tasks #${i + 1} has an invalid status.`);
    for (const f of ['dueDate', 'followUpDate']) if (r[f] && !DATE_RE.test(r[f])) errors.push(`tasks #${i + 1} has an invalid ${f}.`);
  });
  file.data.commitments.forEach((r, i) => {
    if (!DATE_RE.test(r.date || '')) errors.push(`commitments #${i + 1} has an invalid date.`);
    for (const f of ['start', 'end']) if (r[f] && !TIME_RE.test(r[f])) errors.push(`commitments #${i + 1} has an invalid ${f} time.`);
  });
  file.data.bellSchedules.forEach((r, i) => {
    if (!['cottonwood', 'idyllwild'].includes(r.campus)) errors.push(`bellSchedules #${i + 1} has an invalid campus.`);
    if (!Array.isArray(r.periods)) errors.push(`bellSchedules #${i + 1} has no periods.`);
  });
  file.data.dayOverrides.forEach((r, i) => {
    if (!DATE_RE.test(r?.date || '')) errors.push(`dayOverrides #${i + 1} has an invalid date.`);
  });
  for (const t of ['specialDays', 'walkthroughs', 'checkIns']) {
    file.data[t].forEach((r, i) => { if (!DATE_RE.test(r?.date || '')) errors.push(`${t} #${i + 1} has an invalid date.`); });
  }
  file.data.dayResets.forEach((r, i) => { if (!DATE_RE.test(r?.date || '')) errors.push(`dayResets #${i + 1} has an invalid date.`); });
  file.data.alertStates.forEach((r, i) => { if (typeof r?.key !== 'string') errors.push(`alertStates #${i + 1} has no key.`); });
  file.data.meta.forEach((r, i) => {
    if (typeof r?.key !== 'string') errors.push(`meta #${i + 1} has no key.`);
  });
  for (const t of V3_CAMPUS) {
    file.data[t].forEach((r, i) => { if (!RECORD_CAMPUSES.includes(r?.campus)) errors.push(`${t} #${i + 1} has an invalid campus.`); });
  }
  for (const t of V3_DATED) {
    file.data[t].forEach((r, i) => { if (!DATE_RE.test(r?.date || '')) errors.push(`${t} #${i + 1} has an invalid date.`); });
  }
  for (const [t, field, target] of LINKS) {
    const ids = new Set(file.data[target].map((x) => x.id));
    file.data[t].forEach((r, i) => { if (r[field] && !ids.has(r[field])) errors.push(`${t} #${i + 1} links to a ${target} record that is not in the backup.`); });
  }
  // Links must point at records that exist in the same backup.
  const commitmentIds = new Set(file.data.commitments.map((c) => c.id));
  const walkthroughIds = new Set(file.data.walkthroughs.map((w) => w.id));
  const taskIds = new Set(file.data.tasks.map((t) => t.id));
  file.data.tasks.forEach((r, i) => {
    if (r.commitmentId && !commitmentIds.has(r.commitmentId)) errors.push(`tasks #${i + 1} links to a commitment that is not in the backup.`);
    if (r.walkthroughId && !walkthroughIds.has(r.walkthroughId)) errors.push(`tasks #${i + 1} links to a walkthrough that is not in the backup.`);
  });
  file.data.walkthroughs.forEach((r, i) => {
    for (const id of r.linkedTaskIds || []) if (!taskIds.has(id)) errors.push(`walkthroughs #${i + 1} links to a task that is not in the backup.`);
  });

  const counts = Object.fromEntries(BACKUP_TABLES.map((t) => [t, file.data[t].length]));
  return { ok: errors.length === 0, errors: errors.slice(0, 20), counts };
}

/** Fill in tables that older backups did not have yet. */
function normalize(file) {
  const data = { ...file.data };
  for (const t of BACKUP_TABLES) if (data[t] === undefined) data[t] = [];
  return { ...file, data };
}

/** Save a safety copy of current data. Keeps the newest 3. */
export async function createRestorePoint(reason = 'Before restore') {
  const snapshot = await buildBackup();
  const point = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), reason, snapshot };
  await db.restorePoints.put(point);
  const all = await db.restorePoints.orderBy('createdAt').toArray();
  const extra = all.slice(0, Math.max(0, all.length - 3));
  await db.restorePoints.bulkDelete(extra.map((p) => p.id));
  return point;
}

/**
 * Restore a validated backup.
 * mode 'replace': current data is replaced by the backup.
 * mode 'add': only records whose ids are not already here are added;
 *             existing records are never overwritten.
 * Returns { added, skipped }.
 */
export async function restoreBackup(file, mode) {
  const check = validateBackup(file);
  if (!check.ok) throw new Error('This backup did not pass validation, so nothing was changed.');
  if (!['replace', 'add'].includes(mode)) throw new Error('Unknown restore mode.');
  file = normalize(file);
  await createRestorePoint(mode === 'replace' ? 'Before replacing all data' : 'Before adding records');

  const result = { added: 0, skipped: [] };
  const tables = BACKUP_TABLES.map((t) => db.table(t));
  await db.transaction('rw', tables, async () => {
    for (const t of BACKUP_TABLES) {
      const table = db.table(t);
      const rows = file.data[t];
      if (mode === 'replace') {
        await table.clear();
        await table.bulkPut(rows);
        result.added += rows.length;
      } else {
        const keyName = table.schema.primKey.name;
        for (const row of rows) {
          const exists = await table.get(row[keyName]);
          if (exists) result.skipped.push(`${t}: ${row.title || row[keyName]}`);
          else { await table.put(row); result.added++; }
        }
      }
    }
  });
  return result;
}

export function backupFileName(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `ap-assistant-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}
