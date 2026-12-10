// The on-device database (IndexedDB through Dexie).
// To change the shape of stored data later, add a new db.version(N) block
// with an .upgrade() step. Never edit an old version block.
import Dexie from 'dexie';

// The internal name stays as-is so existing data keeps loading after the
// app was renamed to Assistant Principal Assistant.
export const DB_NAME = 'vice-principal-hub';
export const SCHEMA_VERSION = 5;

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

// Version 3 adds the extra tools. Existing tables and data are untouched.
db.version(3).stores({
  // Positive recognition: { to, toType, message, date, campus, delivered }
  shoutOuts: 'id, date, campus',
  // Safety and drill runbooks (her own notes; the school's official plan wins)
  runbooks: 'id, campus',
  // A record of each drill run from a runbook
  drillLogs: 'id, date, campus, runbookId',
  // Staff directory for coverage, duties and assignments (adults only)
  staff: 'id, campus',
  // Teacher absences and who covers them
  absences: 'id, date, campus',
  // Recurring duties with a rotation of staff
  duties: 'id, campus',
  // Rooms, testing spaces and Chromebook carts
  resources: 'id, campus, kind',
  // Bookings of those resources
  bookings: 'id, date, campus, resourceId',
  // Message templates (drafts are copied out, never sent or stored)
  templates: 'id',
  // Saved class lists for the randomizers (first names or initials only)
  rosters: 'id, campus',
  // Meeting prep: agenda, notes, action items
  meetings: 'id, date, campus',
});

// Version 4 adds the wins jar.
db.version(4).stores({
  // Small good moments she wants to remember: { text, date, campus }
  wins: 'id, date, campus',
});

// Version 5 adds the private keepsake collection (see src/keepsake/).
// These tables are deliberately NOT in BACKUP_TABLES: normal backups,
// restores and restore points never read, write or clear them.
db.version(5).stores({
  keepsakes: 'id, status',
  keepsakePhotos: 'id, messageId',
  keepsakeState: 'key',
});

/** Tables included in a normal backup, in restore order. */
export const BACKUP_TABLES = [
  'tasks', 'commitments', 'bellSchedules', 'dayOverrides', 'meta',
  'specialDays', 'walkthroughs', 'checkIns', 'dayResets', 'alertStates',
  'shoutOuts', 'runbooks', 'drillLogs', 'staff', 'absences', 'duties',
  'resources', 'bookings', 'templates', 'rosters', 'meetings', 'wins',
];

/** Schema version in which each table first appeared (older backups lack later tables). */
export const TABLE_SINCE = {
  tasks: 1, commitments: 1, bellSchedules: 1, dayOverrides: 1, meta: 1,
  specialDays: 2, walkthroughs: 2, checkIns: 2, dayResets: 2, alertStates: 2,
  shoutOuts: 3, runbooks: 3, drillLogs: 3, staff: 3, absences: 3, duties: 3,
  resources: 3, bookings: 3, templates: 3, rosters: 3, meetings: 3, wins: 4,
};
