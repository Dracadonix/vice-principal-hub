// Small device-only preferences in localStorage. The campus *view* lives
// here, completely apart from the records, so switching views can never
// change a record.
const KEY = 'vph.prefs';

const DEFAULTS = { view: null }; // null = follow today's campus

export function loadPrefs() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function savePrefs(prefs) {
  localStorage.setItem(KEY, JSON.stringify(prefs));
}
