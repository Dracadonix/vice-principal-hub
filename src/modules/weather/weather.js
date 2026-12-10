// Optional weather from Open-Meteo (free, no key, no account). Off by default.
// Only a rounded location (about 10 km) ever leaves the device, and results
// are cached so the app still shows the last forecast offline.
const CACHE = 'apa.weather';
const MAX_AGE = 60 * 60 * 1000; // refresh at most hourly

/** Round to 0.1° (about 11 km) so an exact address is never sent. */
export const roundCoord = (x) => Math.round(x * 10) / 10;

/** °F for the US and a few others, °C everywhere else. */
export function defaultUnit(locale = (typeof navigator !== 'undefined' && navigator.language) || 'en-US') {
  const region = (locale.split('-')[1] || '').toUpperCase();
  return ['US', 'LR', 'MM', 'BS', 'BZ', 'KY', 'PW', 'FM', 'MH'].includes(region) ? 'F' : 'C';
}

// WMO weather codes → words and a small mark
const CODES = [
  [[0], 'Clear', '☀️'], [[1], 'Mostly clear', '🌤️'], [[2], 'Partly cloudy', '⛅'], [[3], 'Cloudy', '☁️'],
  [[45, 48], 'Fog', '🌫️'], [[51, 53, 55, 56, 57], 'Drizzle', '🌦️'], [[61, 63, 65, 66, 67, 80, 81, 82], 'Rain', '🌧️'],
  [[71, 73, 75, 77, 85, 86], 'Snow', '🌨️'], [[95, 96, 99], 'Thunderstorms', '⛈️'],
];
export function describe(code) {
  const hit = CODES.find(([list]) => list.includes(code));
  return hit ? { text: hit[1], mark: hit[2] } : { text: 'Weather', mark: '🌡️' };
}

export function forecastUrl(lat, lon, unit) {
  const q = new URLSearchParams({
    latitude: String(roundCoord(lat)), longitude: String(roundCoord(lon)),
    current: 'temperature_2m,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    temperature_unit: unit === 'F' ? 'fahrenheit' : 'celsius', timezone: 'auto', forecast_days: '2',
  });
  return `https://api.open-meteo.com/v1/forecast?${q}`;
}

/** Turn Open-Meteo's answer into what Today shows, including the umbrella heads-up. */
export function summarize(json, unit) {
  const d = json.daily || {};
  const rainTomorrow = d.precipitation_probability_max?.[1] ?? 0;
  const wetCode = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(d.weather_code?.[1]);
  return {
    unit,
    now: { temp: Math.round(json.current?.temperature_2m), ...describe(json.current?.weather_code) },
    today: { high: Math.round(d.temperature_2m_max?.[0]), low: Math.round(d.temperature_2m_min?.[0]) },
    tomorrow: { high: Math.round(d.temperature_2m_max?.[1]), low: Math.round(d.temperature_2m_min?.[1]), rain: rainTomorrow, ...describe(d.weather_code?.[1]) },
    umbrella: rainTomorrow >= 50 || (wetCode && rainTomorrow >= 30),
  };
}

export function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch { return null; }
}

/** Fetch (or reuse the cached) forecast for a place. Never throws; returns the best it has. */
export async function getWeather(place, unit, { force = false, fetchFn = fetch, now = Date.now() } = {}) {
  const key = `${roundCoord(place.lat)},${roundCoord(place.lon)},${unit}`;
  const cached = readCache();
  if (!force && cached && cached.key === key && now - cached.at < MAX_AGE) return { ...cached.data, cached: true };
  try {
    const res = await fetchFn(forecastUrl(place.lat, place.lon, unit));
    if (!res.ok) throw new Error(`Weather service said ${res.status}`);
    const data = summarize(await res.json(), unit);
    try { localStorage.setItem(CACHE, JSON.stringify({ key, at: now, data })); } catch {}
    return data;
  } catch (e) {
    if (cached && cached.key === key) return { ...cached.data, cached: true, stale: true };
    return { error: 'Weather is unavailable right now.' };
  }
}

/** Look up a typed city with Open-Meteo's free geocoder. Returns a rounded place. */
export async function findCity(name, fetchFn = fetch) {
  const res = await fetchFn(`https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name, count: '1', language: 'en', format: 'json' })}`);
  if (!res.ok) throw new Error('Could not look up that place right now.');
  const hit = (await res.json()).results?.[0];
  if (!hit) throw new Error(`Couldn't find "${name}". Try a nearby town.`);
  return { lat: roundCoord(hit.latitude), lon: roundCoord(hit.longitude), name: [hit.name, hit.admin1].filter(Boolean).join(', ') };
}
