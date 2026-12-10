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

/**
 * Today's set: one message from each category, stable for the whole day.
 * Each pick avoids messages shown in the last 40 days of history.
 */
export async function dailySet(iso, messages = MESSAGES) {
  const state = await loadPerspective();
  const cats = [...new Set(messages.map((m) => m.category))];
  const recent = new Set(state.history.filter((h) => h.date !== iso).slice(-40 * cats.length).map((h) => h.id));
  const byId = Object.fromEntries(messages.map((m) => [m.id, m]));
  const todays = state.history.filter((h) => h.date === iso).map((h) => byId[h.id]).filter(Boolean);
  const out = [];
  let changed = false;
  for (const cat of cats) {
    let pick = todays.find((m) => m.category === cat);
    if (!pick) {
      const inCat = messages.filter((m) => m.category === cat);
      const fresh = inCat.filter((m) => !recent.has(m.id));
      const list = fresh.length ? fresh : inCat;
      pick = list[hashString(iso + cat) % list.length];
      state.history.push({ id: pick.id, date: iso });
      changed = true;
    }
    out.push(pick);
  }
  if (changed) { state.history = state.history.slice(-365 * cats.length); await setMeta(KEY, state); }
  // Start on a different category each day so the first card varies.
  const start = hashString(iso) % out.length;
  return [...out.slice(start), ...out.slice(0, start)];
}

/**
 * A fresh set each time the app is opened: one message per category,
 * skipping anything seen in the last several opens. Stays the same while
 * she moves around the app, and changes on the next open.
 */
let sessionCache = null;
export async function setForThisOpen(iso, messages = MESSAGES, rand = Math.random) {
  if (sessionCache) return sessionCache;
  const state = await loadPerspective();
  const cats = [...new Set(messages.map((m) => m.category))];
  const recent = new Set(state.history.slice(-8 * cats.length).map((h) => h.id));
  const out = cats.map((cat) => {
    const inCat = messages.filter((m) => m.category === cat);
    const fresh = inCat.filter((m) => !recent.has(m.id));
    const list = fresh.length ? fresh : inCat;
    return list[Math.floor(rand() * list.length)];
  });
  state.history = [...state.history, ...out.map((m) => ({ id: m.id, date: iso }))].slice(-2000);
  await setMeta(KEY, state);
  const start = Math.floor(rand() * out.length);
  sessionCache = [...out.slice(start), ...out.slice(0, start)];
  return sessionCache;
}
export function _resetSessionForTests() { sessionCache = null; }
