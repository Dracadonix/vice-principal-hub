// First-run setup: bell schedules and the default weekly pattern.
// Runs only when the database is empty, so it never overwrites her data.
import { db } from './db.js';
import { DEFAULT_PATTERN } from './campus.js';
import { newId } from './repo.js';

const REGULAR_DAYS = ['mon', 'tue', 'thu', 'fri'];

// Regular-day schedules provided by Lime (Mon, Tue, Thu, Fri).
// Assumed to be the same at both campuses until confirmed.
export const STARTER_SCHEDULES = [
  {
    name: 'Grades 1–2', order: 1,
    periods: [
      ['Block 1', '08:30', '10:10'], ['Recess', '10:10', '10:30'], ['Block 2', '10:30', '12:00'],
      ['Lunch', '12:00', '12:40'], ['Block 3', '12:40', '13:50'], ['Recess', '13:50', '14:06'], ['Block 4', '14:06', '15:11'],
    ],
  },
  {
    name: 'Grades 3–5', order: 2,
    periods: [
      ['Block 1', '08:30', '10:35'], ['Recess', '10:35', '10:55'], ['Block 2', '10:55', '12:20'],
      ['Lunch', '12:20', '13:00'], ['Block 3', '13:00', '13:50'], ['Recess', '13:50', '14:06'], ['Block 4', '14:06', '15:11'],
    ],
  },
  {
    name: 'Middle school', order: 3,
    periods: [
      ['Advisory', '08:30', '08:43'], ['Period 1', '08:43', '09:39'], ['Period 2', '09:39', '10:35'],
      ['Nutrition break', '10:35', '10:44'], ['Period 3', '10:44', '11:40'], ['Period 4', '11:40', '12:36'],
      ['Lunch', '12:36', '13:16'], ['Period 5', '13:16', '14:12'], ['Period 6', '14:15', '15:11'],
    ],
  },
];

export function starterSchedules(campus) {
  const now = new Date().toISOString();
  return STARTER_SCHEDULES.map((s) => ({
    id: newId(),
    campus,
    name: s.name,
    order: s.order,
    weekdays: [...REGULAR_DAYS],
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
  });
}
