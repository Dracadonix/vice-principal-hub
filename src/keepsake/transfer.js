// Moving the collection between devices, and bringing in form responses.
//
// The keepsake file is separate from the normal backup on purpose: normal
// backups never contain this collection, so restoring or sharing one can
// never reveal it. Importing never changes whether it is revealed.
import { db } from '../data/db.js';
import { requireOwner } from './owner.js';
import { saveMessage, ROLES } from './store.js';

export const KEEPSAKE_APP = 'vice-principal-hub';
export const KEEPSAKE_KIND = 'keepsake';
export const KEEPSAKE_FORMAT = 1;

const toB64 = (bytes) => {
  const u8 = new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (b64) => {
  const s = atob(b64);
  const u8 = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  return u8.buffer;
};

export async function exportKeepsake() {
  requireOwner();
  const messages = await db.keepsakes.toArray();
  const photos = (await db.keepsakePhotos.toArray()).map((p) => ({ id: p.id, messageId: p.messageId, type: p.type, name: p.name, addedAt: p.addedAt, data: toB64(p.bytes) }));
  return { app: KEEPSAKE_APP, kind: KEEPSAKE_KIND, format: KEEPSAKE_FORMAT, exportedAt: new Date().toISOString(), messages, photos };
}

export function keepsakeFileName(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `private-keepsake-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

export function validateKeepsake(file) {
  const errors = [];
  if (!file || typeof file !== 'object' || file.app !== KEEPSAKE_APP || file.kind !== KEEPSAKE_KIND) {
    return { ok: false, errors: ['This is not a keepsake file from this app.'] };
  }
  if (file.format !== KEEPSAKE_FORMAT) return { ok: false, errors: [`This file uses format ${file.format}, which this version cannot read.`] };
  if (!Array.isArray(file.messages) || !Array.isArray(file.photos)) return { ok: false, errors: ['The file is missing its messages or photos.'] };
  const ids = new Set();
  file.messages.forEach((m, i) => {
    if (!m || typeof m.id !== 'string' || !m.id) errors.push(`Message #${i + 1} has no id.`);
    else if (ids.has(m.id)) errors.push(`Message #${i + 1} repeats an id.`);
    else ids.add(m.id);
    if (!String(m?.text || '').trim()) errors.push(`Message #${i + 1} is empty.`);
  });
  file.photos.forEach((p, i) => {
    if (!p || typeof p.id !== 'string') errors.push(`Photo #${i + 1} has no id.`);
    if (!ids.has(p?.messageId)) errors.push(`Photo #${i + 1} belongs to a message that is not in the file.`);
    if (!/^image\//.test(p?.type || '') || typeof p?.data !== 'string') errors.push(`Photo #${i + 1} is not a picture.`);
  });
  return { ok: !errors.length, errors: errors.slice(0, 20), counts: { messages: file.messages.length, photos: file.photos.length } };
}

/**
 * Add messages and photos from a keepsake file. Records already on this
 * device (same id) are never overwritten. Returns { added, skipped, photos }.
 */
export async function importKeepsake(file) {
  requireOwner();
  const check = validateKeepsake(file);
  if (!check.ok) throw new Error('This file did not pass checks, so nothing was changed.');
  const result = { added: 0, skipped: 0, photos: 0 };
  await db.transaction('rw', db.keepsakes, db.keepsakePhotos, async () => {
    for (const m of file.messages) {
      if (await db.keepsakes.get(m.id)) { result.skipped++; continue; }
      await db.keepsakes.put(m);
      result.added++;
    }
    for (const p of file.photos) {
      if (await db.keepsakePhotos.get(p.id)) continue;
      await db.keepsakePhotos.put({ id: p.id, messageId: p.messageId, type: p.type, name: p.name || '', addedAt: p.addedAt || new Date().toISOString(), bytes: fromB64(p.data) });
      result.photos++;
    }
  });
  return result;
}

// ---------- Google Form responses (CSV) ----------

/** RFC 4180 CSV: quoted fields, doubled quotes, newlines inside quotes. */
export function parseCSV(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  text = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((f) => f.trim()));
}

// Which form question goes where, matched loosely by its wording.
const COLUMNS = {
  timestamp: /^timestamp$|time ?stamp/i,
  nameDisplay: /name appear|show your name|display/i,
  name: /your name|^name/i,
  role: /role|relationship/i,
  campus: /campus|school/i,
  text: /message|kind words|note to her/i,
  consent: /okay to show|ok to show|permission|consent/i,
  privateNote: /anything i should know|private|for me/i,
};

export function mapColumns(header) {
  const map = {};
  const taken = new Set();
  // Most specific first, so "How should your name appear" isn't taken as the name.
  for (const key of ['timestamp', 'nameDisplay', 'consent', 'privateNote', 'text', 'role', 'campus', 'name']) {
    const idx = header.findIndex((h, i) => !taken.has(i) && COLUMNS[key].test(h.trim()));
    if (idx >= 0) { map[key] = idx; taken.add(idx); }
  }
  return map;
}

function toISO(stamp) {
  const m = String(stamp || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); // Google: M/D/YYYY H:MM:SS
  if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  const iso = String(stamp || '').match(/^(\d{4}-\d{2}-\d{2})/);
  return iso ? iso[1] : '';
}

function hashKey(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return 'form-' + h.toString(36);
}

/** Turn CSV text into draft messages. Pure; writes nothing. */
export function formRowsToDrafts(csvText) {
  const rows = parseCSV(csvText);
  if (rows.length < 2) return { drafts: [], problems: ['The file has no responses in it.'], map: {} };
  const [header, ...body] = rows;
  const map = mapColumns(header);
  if (map.text === undefined) return { drafts: [], problems: ['Could not find the message column. Is this the form responses file?'], map };
  const get = (r, k) => (map[k] === undefined ? '' : String(r[map[k]] ?? '').trim());
  const drafts = [];
  const problems = [];
  body.forEach((r, i) => {
    const text = get(r, 'text');
    if (!text) { problems.push(`Response ${i + 1} has no message, skipped.`); return; }
    const disp = get(r, 'nameDisplay').toLowerCase();
    const name = get(r, 'name');
    const nameDisplay = !name || /anonym/.test(disp) ? 'anonymous' : /first/.test(disp) ? 'first' : 'full';
    const roleRaw = get(r, 'role');
    const role = ROLES.find((x) => x.toLowerCase() === roleRaw.toLowerCase()) || 'Other';
    const campusRaw = get(r, 'campus').toLowerCase();
    const campus = /both/.test(campusRaw) ? 'both' : /cotton/.test(campusRaw) ? 'cottonwood' : /idyll/.test(campusRaw) ? 'idyllwild' : 'neither';
    const consentRaw = get(r, 'consent');
    const consent = map.consent !== undefined && !!consentRaw && !/^(no|false|n)$/i.test(consentRaw);
    const extra = roleRaw && role === 'Other' && roleRaw.toLowerCase() !== 'other' ? `Role given: ${roleRaw}` : '';
    drafts.push({
      text, name, nameDisplay, role, campus, consent,
      receivedOn: toISO(get(r, 'timestamp')),
      privateNote: [get(r, 'privateNote'), extra].filter(Boolean).join('\n'),
      status: 'draft', source: 'form',
      importKey: hashKey(get(r, 'timestamp') + '|' + name + '|' + text),
    });
  });
  return { drafts, problems, map };
}

/** Save form responses as drafts. Responses already imported are skipped. */
export async function importFormDrafts(drafts) {
  requireOwner();
  const known = new Set((await db.keepsakes.toArray()).map((m) => m.importKey).filter(Boolean));
  let added = 0, skipped = 0;
  for (const d of drafts) {
    if (known.has(d.importKey)) { skipped++; continue; }
    await saveMessage({ ...d, status: 'draft' });
    known.add(d.importKey);
    added++;
  }
  return { added, skipped };
}
