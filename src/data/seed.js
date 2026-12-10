// First-run setup: bell schedules and the default weekly pattern.
// Runs only when the database is empty, so it never overwrites her data.
import { db } from './db.js';
import { DEFAULT_PATTERN } from './campus.js';
import { newId } from './repo.js';

const REGULAR_DAYS = ['mon', 'tue', 'thu', 'fri'];

// Schedules provided by Lime. The same schedules apply at both campuses.
// Regular days are Mon, Tue, Thu, Fri; Wednesday is an early-release day.
export const STARTER_SCHEDULES = [
  {
    name: 'Grades 1–2', order: 1, weekdays: REGULAR_DAYS,
    periods: [
      ['Block 1', '08:30', '10:10'], ['Recess', '10:10', '10:30'], ['Block 2', '10:30', '12:00'],
      ['Lunch', '12:00', '12:40'], ['Block 3', '12:40', '13:50'], ['Recess', '13:50', '14:06'], ['Block 4', '14:06', '15:11'],
    ],
  },
  {
    name: 'Grades 3–5', order: 2, weekdays: REGULAR_DAYS,
    periods: [
      ['Block 1', '08:30', '10:35'], ['Recess', '10:35', '10:55'], ['Block 2', '10:55', '12:20'],
      ['Lunch', '12:20', '13:00'], ['Block 3', '13:00', '13:50'], ['Recess', '13:50', '14:06'], ['Block 4', '14:06', '15:11'],
    ],
  },
  {
    name: 'Middle school', order: 3, weekdays: REGULAR_DAYS,
    periods: [
      ['Advisory', '08:30', '08:43'], ['Period 1', '08:43', '09:39'], ['Period 2', '09:39', '10:35'],
      ['Nutrition break', '10:35', '10:44'], ['Period 3', '10:44', '11:40'], ['Period 4', '11:40', '12:36'],
      ['Lunch', '12:36', '13:16'], ['Period 5', '13:16', '14:12'], ['Period 6', '14:15', '15:11'],
    ],
  },
  {
    name: 'Grades 1–2 (Wednesday)', order: 1, weekdays: ['wed'],
    periods: [
      ['Block 1', '08:30', '10:00'], ['Recess', '10:00', '10:11'], ['Block 2', '10:11', '12:10'],
      ['Lunch', '12:10', '12:40'], ['Block 3', '12:40', '13:01'],
    ],
  },
  {
    name: 'Grades 3–5 (Wednesday)', order: 2, weekdays: ['wed'],
    periods: [
      ['Block 1', '08:30', '10:25'], ['Recess', '10:25', '10:36'], ['Block 2', '10:36', '12:25'],
      ['Lunch', '12:25', '12:55'], ['Block 3', '12:55', '13:01'],
    ],
  },
  {
    name: 'Middle school (Wednesday)', order: 3, weekdays: ['wed'],
    periods: [
      ['Advisory', '08:30', '08:41'], ['Period 1', '08:41', '09:24'], ['Period 2', '09:24', '10:07'],
      ['Nutrition break', '10:07', '10:16'], ['Period 3', '10:16', '10:59'], ['Period 4', '10:59', '11:42'],
      ['Lunch', '11:42', '12:12'], ['Period 5', '12:12', '12:55'], ['Period 6', '12:58', '13:41'],
    ],
  },
];

// Bump this when starter schedules are added, so devices that already
// opened the app receive the new ones once (existing schedules are kept).
export const STARTER_VERSION = 2;

export function starterSchedules(campus) {
  const now = new Date().toISOString();
  return STARTER_SCHEDULES.map((s) => ({
    id: newId(),
    campus,
    name: s.name,
    order: s.order,
    weekdays: [...s.weekdays],
    periods: s.periods.map(([name, start, end]) => ({ name, start, end })),
    createdAt: now,
    updatedAt: now,
  }));
}

export async function seedIfEmpty() {
  await db.transaction('rw', db.meta, db.bellSchedules, async () => {
    const seeded = await db.meta.get('seeded');
    if (seeded) return;
    if ((await db.bellSchedules.count()) === 0) {
      await db.bellSchedules.bulkPut([...starterSchedules('cottonwood'), ...starterSchedules('idyllwild')]);
    }
    if (!(await db.meta.get('weeklyPattern'))) {
      await db.meta.put({ key: 'weeklyPattern', value: { ...DEFAULT_PATTERN } });
    }
    await db.meta.put({ key: 'seeded', value: new Date().toISOString() });
    // A brand-new install gets the short welcome tour (people already using the app don't).
    try { if (!localStorage.getItem('apa.tour')) localStorage.setItem('apa.tour', 'pending'); } catch { /* storage blocked */ }
    await db.meta.put({ key: 'starterVersion', value: STARTER_VERSION });
  });
  await addMissingStarterSchedules();
}

/** One-time top-up for devices set up before newer starter schedules existed. */
export async function addMissingStarterSchedules() {
  await db.transaction('rw', db.meta, db.bellSchedules, async () => {
    const version = (await db.meta.get('starterVersion'))?.value || 1;
    if (version >= STARTER_VERSION) return;
    const existing = await db.bellSchedules.toArray();
    for (const campus of ['cottonwood', 'idyllwild']) {
      const names = new Set(existing.filter((s) => s.campus === campus).map((s) => s.name));
      const missing = starterSchedules(campus).filter((s) => !names.has(s.name));
      if (missing.length) await db.bellSchedules.bulkPut(missing);
    }
    await db.meta.put({ key: 'starterVersion', value: STARTER_VERSION });
  });
}
