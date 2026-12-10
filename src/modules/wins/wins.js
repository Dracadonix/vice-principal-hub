// Wins jar helpers. Pure functions, easy to test.
import { addDays } from '../../data/dates.js';

function hash(s) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

/**
 * A past win to bring back today, or null. Stable for the whole day.
 * Prefers wins from at least a week ago so it feels like a memory.
 */
export function winForToday(wins, today) {
  const past = wins.filter((w) => w.date < today);
  if (!past.length) return null;
  const older = past.filter((w) => w.date <= addDays(today, -7));
  const pool = (older.length ? older : past).slice().sort((a, b) => a.id.localeCompare(b.id));
  return pool[hash(today) % pool.length];
}

/** A busy or hard day: several things need attention, or something is overdue. */
export function isBusyDay(groups) {
  const att = groups?.needsAttention || [];
  return att.length >= 3 || att.some((a) => a.rule === 'overdue');
}

export function randomWin(wins, exceptId) {
  const pool = wins.length > 1 ? wins.filter((w) => w.id !== exceptId) : wins;
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}
