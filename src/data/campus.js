// Campus rules. Everything here is read-only: these functions decide what
// is shown, and never change a record.
import { weekdayKey } from './dates.js';

export const CAMPUSES = {
  cottonwood: { id: 'cottonwood', name: 'Cottonwood', short: 'CW' },
  idyllwild: { id: 'idyllwild', name: 'Idyllwild', short: 'IW' },
  shared: { id: 'shared', name: 'Shared', short: 'Both' },
};

/** Values a record's `campus` field may hold. */
export const RECORD_CAMPUSES = ['cottonwood', 'idyllwild', 'shared'];

/** Views the campus selector offers. */
export const VIEWS = ['cottonwood', 'idyllwild', 'both'];

export const VIEW_LABELS = {
  cottonwood: 'Cottonwood',
  idyllwild: 'Idyllwild',
  both: 'Both Campuses',
};

/** Is this record visible in the selected view? Pure, read-only. */
export function visibleIn(view, record) {
  if (!record) return false;
  if (view === 'both') return true;
  return record.campus === view || record.campus === 'shared';
}

export function filterByView(view, records) {
  return (records || []).filter((r) => visibleIn(view, r));
}

/** Default weekly pattern: Idyllwild Mon to Wed, Cottonwood Thu and Fri. */
export const DEFAULT_PATTERN = {
  mon: 'idyllwild', tue: 'idyllwild', wed: 'idyllwild',
  thu: 'cottonwood', fri: 'cottonwood', sat: 'off', sun: 'off',
};

/**
 * Where is she scheduled on a date? A one-day override wins over the
 * weekly pattern. Returns 'cottonwood' | 'idyllwild' | 'offsite' | 'off'.
 */
export function campusForDate(iso, pattern, overrides) {
  const o = (overrides || []).find((x) => x.date === iso);
  if (o) return o.campus;
  return (pattern || DEFAULT_PATTERN)[weekdayKey(iso)] || 'off';
}

export const DAY_LABELS = {
  cottonwood: 'Cottonwood',
  idyllwild: 'Idyllwild',
  offsite: 'Off-site / district',
  off: 'No school day',
};
