// Colour themes, seasons and birthday mode. Display only: none of this ever
// changes a record.
export const PALETTES = {
  campus: { label: 'Campus colours', note: 'Follows the campus you are viewing' },
  sage: { label: 'Sage', accent: '#4a6b52', accent2: '#a9bfa3', soft: '#e6eee4', bg: '#f4f6f1' },
  sea: { label: 'Sea', accent: '#2c5f73', accent2: '#9cc3cf', soft: '#e1eef2', bg: '#f1f6f7' },
  lavender: { label: 'Lavender', accent: '#5c4c88', accent2: '#bdb2dc', soft: '#ece8f6', bg: '#f6f4fa' },
  rose: { label: 'Rose', accent: '#87404f', accent2: '#dcb0bb', soft: '#f6e7eb', bg: '#faf4f5' },
  clay: { label: 'Clay', accent: '#874c2f', accent2: '#d9b49c', soft: '#f5e8df', bg: '#f9f4ef' },
};

/** Apply a palette to the page (inline custom properties beat the campus theme). */
export function applyPalette(key, root = document.documentElement) {
  const p = PALETTES[key];
  const props = { '--accent': 'accent', '--accent-2': 'accent2', '--accent-soft': 'soft', '--bg': 'bg' };
  for (const [prop, k] of Object.entries(props)) {
    if (p && p[k]) root.style.setProperty(prop, p[k]);
    else root.style.removeProperty(prop);
  }
}

// ---- Contrast (WCAG) ----
function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// ---- Seasons (meteorological: Dec–Feb is winter in the north) ----
const NORTH = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
const FLIP = { winter: 'summer', summer: 'winter', spring: 'autumn', autumn: 'spring' };
export const SEASON_LABELS = { winter: 'Winter', spring: 'Spring', summer: 'Summer', autumn: 'Autumn' };
export const SEASON_MARKS = { winter: '❄', spring: '✿', summer: '☀', autumn: '❦' };
export function seasonFor(iso, hemisphere = 'north') {
  const s = NORTH[Number(iso.slice(5, 7)) - 1];
  return hemisphere === 'south' ? FLIP[s] : s;
}

// ---- Birthday ----
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/** Is `iso` her birthday? Feb 29 birthdays are celebrated on Feb 28 in other years. */
export function isBirthday(iso, bday) {
  if (!bday?.month || !bday?.day) return false;
  const y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7)), d = Number(iso.slice(8, 10));
  if (bday.month === 2 && bday.day === 29 && !leap(y)) return m === 2 && d === 28;
  return m === bday.month && d === bday.day;
}
