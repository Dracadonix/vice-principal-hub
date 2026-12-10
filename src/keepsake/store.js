// Data layer for the private keepsake collection (shown to her as
// "Kind Words" only after the owner reveals it).
//
// Two kinds of functions live here:
//  * owner functions (admin screen): every one calls requireOwner() first.
//  * recipient functions: return nothing at all unless the collection is
//    PUBLISHED, and even then only APPROVED messages with consent, stripped
//    of private fields. Recipient screens use these and nothing else.
import { db } from '../data/db.js';
import { requireOwner } from './owner.js';

export const UNPUBLISHED = 'UNPUBLISHED';
export const PUBLISHED = 'PUBLISHED';
const PUB_KEY = 'publication';

export const ROLES = ['Teacher', 'Staff', 'Admin', 'Family', 'Friend', 'Student', 'Other'];
export const NAME_DISPLAY = { full: 'Full name', first: 'First name only', anonymous: 'Anonymous' };
export const SOURCES = { typed: 'Typed in', handwritten: 'Handwritten card', form: 'Online form', imported: 'Imported file' };
export const MSG_CAMPUSES = ['cottonwood', 'idyllwild', 'both', 'neither'];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// ---------- publication state ----------

/** Anything other than an explicit PUBLISHED record counts as hidden. */
export async function getPublication() {
  const rec = await db.keepsakeState.get(PUB_KEY);
  return rec?.state === PUBLISHED ? rec : { key: PUB_KEY, state: UNPUBLISHED };
}
export async function isPublished() {
  return (await getPublication()).state === PUBLISHED;
}

/** The only way to reveal. Never called automatically. */
export async function reveal(confirmWord) {
  requireOwner();
  if (confirmWord !== 'REVEAL') throw new Error('Type REVEAL to confirm.');
  await db.keepsakeState.put({ key: PUB_KEY, state: PUBLISHED, changedAt: new Date().toISOString() });
}
/** Hide again. Content is kept. */
export async function hide() {
  requireOwner();
  await db.keepsakeState.put({ key: PUB_KEY, state: UNPUBLISHED, changedAt: new Date().toISOString() });
}

// ---------- owner: messages ----------

function clean(m) {
  const text = String(m.text || '').trim();
  if (!text) throw new Error('Please add the message.');
  const nameDisplay = NAME_DISPLAY[m.nameDisplay] ? m.nameDisplay : (m.name ? 'full' : 'anonymous');
  if (nameDisplay !== 'anonymous' && !String(m.name || '').trim()) throw new Error('Add a name, or choose Anonymous.');
  if (m.receivedOn && !DATE_RE.test(m.receivedOn)) throw new Error('The date received is not valid.');
  const status = m.status === 'approved' ? 'approved' : 'draft';
  if (status === 'approved' && !m.consent) throw new Error('Approve a message only once the sender gave permission to share it.');
  return {
    text,
    name: String(m.name || '').trim(),
    nameDisplay,
    role: ROLES.includes(m.role) ? m.role : 'Other',
    campus: MSG_CAMPUSES.includes(m.campus) ? m.campus : 'neither',
    receivedOn: m.receivedOn || '',
    privateNote: String(m.privateNote || ''),
    consent: !!m.consent,
    status,
    featured: !!m.featured,
    favorite: !!m.favorite,
    source: SOURCES[m.source] ? m.source : 'typed',
    importKey: m.importKey || '',
  };
}

export async function listAll() {
  requireOwner();
  const all = await db.keepsakes.toArray();
  return all.sort((a, b) => (b.receivedOn || b.createdAt || '').localeCompare(a.receivedOn || a.createdAt || ''));
}

export async function saveMessage(m) {
  requireOwner();
  const existing = m.id ? await db.keepsakes.get(m.id) : null;
  const now = new Date().toISOString();
  const rec = {
    ...clean({ ...existing, ...m }),
    id: m.id || crypto.randomUUID(),
    createdAt: existing?.createdAt || m.createdAt || now,
    updatedAt: now,
  };
  await db.keepsakes.put(rec);
  return rec;
}

export async function setStatus(id, status) {
  requireOwner();
  const m = await db.keepsakes.get(id);
  if (!m) throw new Error('That message is gone.');
  return saveMessage({ ...m, status });
}

export async function deleteMessage(id) {
  requireOwner();
  await db.transaction('rw', db.keepsakes, db.keepsakePhotos, async () => {
    await db.keepsakePhotos.where('messageId').equals(id).delete();
    await db.keepsakes.delete(id);
  });
}

// ---------- owner: photos of handwritten originals ----------

export async function addPhoto(messageId, { bytes, type, name = '' }) {
  requireOwner();
  if (!(await db.keepsakes.get(messageId))) throw new Error('Save the message before adding a photo.');
  if (!/^image\//.test(type || '')) throw new Error('That file is not a picture.');
  const rec = { id: crypto.randomUUID(), messageId, bytes, type, name, addedAt: new Date().toISOString() };
  await db.keepsakePhotos.put(rec);
  return rec;
}
export async function photosFor(messageId) {
  requireOwner();
  return db.keepsakePhotos.where('messageId').equals(messageId).toArray();
}
export async function deletePhoto(id) {
  requireOwner();
  await db.keepsakePhotos.delete(id);
}

// ---------- what she sees ----------

/** How the sender is shown, following their wishes. */
export function attribution(m) {
  if (m.nameDisplay === 'anonymous' || !m.name) return 'Someone who appreciates you';
  if (m.nameDisplay === 'first') return m.name.split(/\s+/)[0];
  return m.name;
}

const visible = (m) => m.status === 'approved' && m.consent;
function forRecipient(m) {
  return {
    id: m.id, text: m.text, from: attribution(m), role: m.role, campus: m.campus,
    receivedOn: m.receivedOn, featured: m.featured, favorite: m.favorite,
  };
}

/** Approved messages in the shape she sees. preview=true is for the owner's private preview. */
export async function revealedMessages({ preview = false } = {}) {
  if (preview) requireOwner();
  // Both reads start together so live queries notice changes to either table.
  const [pub, rows] = await Promise.all([db.keepsakeState.get(PUB_KEY), db.keepsakes.toArray()]);
  if (!preview && pub?.state !== PUBLISHED) return [];
  const all = rows.filter(visible);
  return all.map(forRecipient).sort((a, b) => (b.receivedOn || '').localeCompare(a.receivedOn || ''));
}

export async function revealedPhotos(messageId, { preview = false } = {}) {
  if (preview) requireOwner();
  else if (!(await isPublished())) return [];
  const m = await db.keepsakes.get(messageId);
  if (!m || !visible(m)) return [];
  return db.keepsakePhotos.where('messageId').equals(messageId).toArray();
}

/** Her favorites. Only touches the favorite flag of a revealed message. */
export async function toggleFavorite(id) {
  if (!(await isPublished())) return false;
  const m = await db.keepsakes.get(id);
  if (!m || !visible(m)) return false;
  await db.keepsakes.update(id, { favorite: !m.favorite });
  return !m.favorite;
}

/** One featured message for the dashboard, steady for the whole day. */
export function featuredForDay(messages, isoDate) {
  const pool = messages.filter((m) => m.featured);
  if (!pool.length) return null;
  const day = Math.floor(Date.parse(isoDate + 'T12:00:00Z') / 86400000);
  return pool[((day % pool.length) + pool.length) % pool.length];
}
