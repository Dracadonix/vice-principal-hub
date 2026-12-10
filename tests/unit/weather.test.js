import { describe, it, expect, beforeEach } from 'vitest';
import { roundCoord, defaultUnit, summarize, getWeather, forecastUrl, findCity } from '../../src/modules/weather/weather.js';

const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });

const SAMPLE = { current: { temperature_2m: 58.4, weather_code: 2 }, daily: { weather_code: [2, 63], temperature_2m_max: [64.2, 57.6], temperature_2m_min: [41, 45], precipitation_probability_max: [5, 70] } };
const ok = (body) => async () => ({ ok: true, json: async () => body });

describe('weather (optional)', () => {
  it('rounds the location to about 10 km before sending it', () => {
    expect(roundCoord(33.74765)).toBe(33.7);
    expect(roundCoord(-116.71234)).toBe(-116.7);
    const url = forecastUrl(33.74765, -116.97123, 'F');
    expect(url).toContain('latitude=33.7');
    expect(url).toContain('longitude=-117');
    expect(url).not.toContain('33.747');
    expect(url).toContain('temperature_unit=fahrenheit');
  });
  it('picks °F for the US and °C elsewhere', () => {
    expect(defaultUnit('en-US')).toBe('F');
    expect(defaultUnit('es-MX')).toBe('C');
    expect(defaultUnit('en-GB')).toBe('C');
  });
  it('summarizes, with an umbrella heads-up when rain is likely tomorrow', () => {
    const s = summarize(SAMPLE, 'F');
    expect(s.now).toMatchObject({ temp: 58, text: 'Partly cloudy' });
    expect(s.tomorrow).toMatchObject({ high: 58, rain: 70, text: 'Rain' });
    expect(s.umbrella).toBe(true);
    expect(summarize({ ...SAMPLE, daily: { ...SAMPLE.daily, precipitation_probability_max: [0, 10], weather_code: [0, 1] } }, 'F').umbrella).toBe(false);
  });
  it('caches for an hour, and falls back to the last forecast offline', async () => {
    let calls = 0;
    const fetchFn = async () => { calls++; return { ok: true, json: async () => SAMPLE }; };
    const place = { lat: 33.7, lon: -117 };
    await getWeather(place, 'F', { fetchFn, now: 1_000 });
    const again = await getWeather(place, 'F', { fetchFn, now: 1_000 + 10 * 60_000 });
    expect(calls).toBe(1);
    expect(again.cached).toBe(true);
    const offline = await getWeather(place, 'F', { fetchFn: async () => { throw new Error('offline'); }, now: 1_000 + 2 * 3_600_000 });
    expect(offline).toMatchObject({ stale: true, umbrella: true });
    expect(await getWeather({ lat: 1, lon: 1 }, 'C', { fetchFn: async () => { throw new Error('x'); } })).toEqual({ error: 'Weather is unavailable right now.' });
  });
  it('looks up a typed town and keeps only a rounded spot', async () => {
    const place = await findCity('Hemet', ok({ results: [{ name: 'Hemet', admin1: 'California', latitude: 33.74761, longitude: -116.97197 }] }));
    expect(place).toEqual({ lat: 33.7, lon: -117, name: 'Hemet, California' });
    await expect(findCity('Nowhereville', ok({}))).rejects.toThrow(/Couldn't find/);
  });
});
