// The on-device database (IndexedDB through Dexie).
// To change the shape of stored data later, add a new db.version(N) block
// with an .upgrade() step. Never edit an old version block.
import Dexie from 'dexie';

// The internal name stays as-is so existing data keeps loading after the
// app was renamed to Assistant Principal Assistant.
export const DB_NAME = 'vice-principal-hub';
export const SCHEMA_VERSION = 1;

export const db = new Dexie(DB_NAME);

db.version(1).stores({
  // Circle Back tasks
  tasks: 'id, campus, status, dueDate, followUpDate',
  // Meetings, duties, appointments, events
  commitments: 'id, campus, date',
  // Bell schedules, one or more per campus
  bellSchedules: 'id, campus',
  // One-day campus overrides: { date, campus, note }
  dayOverrides: 'date',
  // Settings and small app state: { key, value }
  meta: 'key',
  // Automatic safety copies taken before a restore (not included in backups)
  restorePoints: 'id, createdAt',
});

/** Tables included in a normal backup, in restore order. */
export const BACKUP_TABLES = ['tasks', 'commitments', 'bellSchedules', 'dayOverrides', 'meta'];
