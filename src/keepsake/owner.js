// Owner access for the private keepsake admin.
//
// HONEST LIMITS: this is a local PIN, not real security. The PIN is stored
// as a salted PBKDF2 hash on this device only. Anyone with this device, the
// browser's developer tools, or the public source code could get around it.
// It keeps the collection out of casual sight; it does not protect secrets.
import { db } from '../data/db.js';

const PIN_KEY = 'ownerPin';
const ITERATIONS = 150000;

// Unlocked only in memory: a refresh, restart or new tab locks it again.
let unlocked = false;

export const isUnlocked = () => unlocked;
export const lock = () => { unlocked = false; };

export function requireOwner() {
  if (!unlocked) throw new Error('Locked. Enter the owner PIN first.');
}

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16)));

async function derive(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, key, 256);
  return toHex(bits);
}

export function checkPinShape(pin) {
  if (typeof pin !== 'string' || pin.length < 6) throw new Error('Use at least 6 characters.');
}

export async function hasPin() {
  return !!(await db.keepsakeState.get(PIN_KEY));
}

/** First-time setup only. Changing it later needs the current PIN. */
export async function createPin(pin) {
  checkPinShape(pin);
  if (await hasPin()) throw new Error('A PIN is already set.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  await db.keepsakeState.put({ key: PIN_KEY, salt: toHex(salt), hash: await derive(pin, salt), iterations: ITERATIONS });
  unlocked = true;
}

export async function unlock(pin) {
  const rec = await db.keepsakeState.get(PIN_KEY);
  if (!rec) throw new Error('No PIN is set yet.');
  const ok = (await derive(String(pin || ''), fromHex(rec.salt))) === rec.hash;
  unlocked = ok;
  if (!ok) throw new Error('That PIN does not match.');
}

export async function changePin(current, next) {
  await unlock(current);
  checkPinShape(next);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  await db.keepsakeState.put({ key: PIN_KEY, salt: toHex(salt), hash: await derive(next, salt), iterations: ITERATIONS });
}

/**
 * Forgotten PIN: the only way back in is to erase the whole collection on
 * this device (messages, photos, PIN) and hide it. Keep an exported copy.
 */
export async function eraseAndReset(confirmWord) {
  if (confirmWord !== 'ERASE') throw new Error('Type ERASE to confirm.');
  await db.transaction('rw', db.keepsakes, db.keepsakePhotos, db.keepsakeState, async () => {
    await db.keepsakes.clear();
    await db.keepsakePhotos.clear();
    await db.keepsakeState.clear();
  });
  unlocked = false;
}
