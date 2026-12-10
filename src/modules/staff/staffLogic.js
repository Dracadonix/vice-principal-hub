// Pure helpers for coverage balancing and duty rotations.
import { addDays, parseISODate, weekdayKey } from '../../data/dates.js';

/** Who has covered how many slots since `sinceIso` (inclusive). */
export function coverageCounts(absences, sinceIso) {
  const counts = {};
  for (const a of absences) {
    if (a.date < sinceIso) continue;
    for (const s of a.slots || []) if (s.coveredBy) counts[s.coveredBy] = (counts[s.coveredBy] || 0) + 1;
  }
  return counts;
}

/**
 * Staff who could cover on `date` at `campus`, fewest recent covers first.
 * Leaves out anyone absent that day. Suggestions only; she decides.
 */
export function suggestCoverage(staff, absences, date, campus, sinceIso) {
  const out = new Set(absences.filter((a) => a.date === date).map((a) => a.staffId));
  const counts = coverageCounts(absences, sinceIso);
  return staff
    .filter((s) => !out.has(s.id) && (campus === 'shared' || s.campus === campus || s.campus === 'shared'))
    .map((s) => ({ ...s, covers: counts[s.id] || 0 }))
    .sort((a, b) => a.covers - b.covers || a.name.localeCompare(b.name));
}

/** An absence still needs coverage if there is no sub and a slot has nobody. */
export function needsCoverage(a) {
  if (a.sub && a.sub.trim()) return false;
  const slots = a.slots || [];
  return slots.length === 0 || slots.some((s) => !s.coveredBy);
}

function daysBetween(a, b) { return Math.round((parseISODate(b) - parseISODate(a)) / 86400000); }

/** Count of duty days (matching weekdays) from start up to, not including, date. */
function dutyDaysBefore(duty, date) {
  let n = 0;
  for (let d = duty.startDate; d < date; d = addDays(d, 1)) if ((duty.days || []).includes(weekdayKey(d))) n++;
  return n;
}

/** Who is on a duty on `date`, or null if the duty does not run that day. */
export function dutyAssignee(duty, date) {
  if (!(duty.days || []).includes(weekdayKey(date))) return null;
  const r = duty.rotation || [];
  if (!r.length || !duty.startDate || date < duty.startDate) return r[0] ?? null;
  const step = duty.rotateEvery === 'week' ? Math.floor(daysBetween(mondayOf(duty.startDate), mondayOf(date)) / 7) : dutyDaysBefore(duty, date);
  return r[step % r.length];
}

export function mondayOf(iso) {
  const d = parseISODate(iso).getDay();
  return addDays(iso, d === 0 ? -6 : 1 - d);
}
