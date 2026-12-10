// Picks today's message and keeps favorites and history in the database.
import { MESSAGES } from './messages.js';
import { getMeta, setMeta } from '../../data/repo.js';

const KEY = 'perspective';
const EMPTY = { favorites: [], history: [] }; // history: [{ id, date }]

export async function loadPerspective() {
  return { ...EMPTY, ...(await getMeta(KEY, EMPTY)) };
}

function hashString(s) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * Today's message. Stable for the whole day, avoids anything shown in the
 * last 40 days, and is recorded in history the first time it is shown.
 */
export async function messageForDate(iso, messages = MESSAGES) {
  const state = await loadPerspective();
  const already = state.history.find((h) => h.date === iso);
  if (already) return messages.find((m) => m.id === already.id) || messages[0];
  const recent = new Set(state.history.slice(-40).map((h) => h.id));
  const pool = messages.filter((m) => !recent.has(m.id));
  const list = pool.length ? pool : messages;
  const pick = list[hashString(iso) % list.length];
  state.history = [...state.history, { id: pick.id, date: iso }].slice(-365);
  await setMeta(KEY, state);
  return pick;
}

export async function toggleFavorite(id) {
  const state = await loadPerspective();
  state.favorites = state.favorites.includes(id)
    ? state.favorites.filter((f) => f !== id)
    : [...state.favorites, id];
  await setMeta(KEY, state);
  return state;
}
