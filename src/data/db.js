// The on-device database (IndexedDB through Dexie).
// To change the shape of stored data later, add a new db.version(N) block
// with an .upgrade() step. Never edit an old version block.
import Dexie from 'dexie';

// The internal name stays as-is so existing data keeps loading after the
// app was renamed to Assistant Principal Assistant.
export const DB_NAME = 'vice-principal-hub';
export const SCHEMA_VERSION = 2;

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

// Version 2 adds the operational modules and alert responses.
// Existing tables and data are untouched.
db.version(2).stores({
  // Special days: minimum days, assemblies, delays, drills, no school
  specialDays: 'id, date, campus',
  // Walkthrough notes
  walkthroughs: 'id, campus, date',
  // Restorative check-in summaries (no student names)
  checkIns: 'id, date',
  // End-of-day resets, one per date
  dayResets: 'date',
  // Her responses to alerts (dismissed, snoozed, resolved)
  alertStates: 'key',
});

/** Tables included in a normal backup, in restore order. */
export const BACKUP_TABLES = [
  'tasks', 'commitments', 'bellSchedules', 'dayOverrides', 'meta',
  'specialDays', 'walkthroughs', 'checkIns', 'dayResets', 'alertStates',
];

/** Schema version in which each table first appeared (older backups lack later tables). */
export const TABLE_SINCE = {
  tasks: 1, commitments: 1, bellSchedules: 1, dayOverrides: 1, meta: 1,
  specialDays: 2, walkthroughs: 2, checkIns: 2, dayResets: 2, alertStates: 2,
};
