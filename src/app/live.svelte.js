// Live copies of saved records, shared by every screen. They update
// automatically whenever any record changes (Dexie liveQuery), which is
// what makes the awareness engine re-check after every edit.
import { liveQuery } from 'dexie';
import { db } from '../data/db.js';
import { DEFAULT_PATTERN } from '../data/campus.js';
import { evaluate, applyResponses, groupAlerts, DEFAULT_ALERT_PREFS } from '../awareness/engine.js';

export const live = $state({
  tasks: [], commitments: [], schedules: [], overrides: [], specialDays: [],
  walkthroughs: [], dayResets: [], alertStates: [], wins: [], staff: [], absences: [], resources: [], bookings: [], meta: {},
});

let started = false;
export function startLive() {
  if (started) return;
  started = true;
  const bind = (key, fn) => liveQuery(fn).subscribe({ next: (v) => { live[key] = v; }, error: (e) => console.error(e) });
  bind('tasks', () => db.tasks.toArray());
  bind('commitments', () => db.commitments.toArray());
  bind('schedules', () => db.bellSchedules.toArray());
  bind('overrides', () => db.dayOverrides.toArray());
  bind('specialDays', () => db.specialDays.toArray());
  bind('walkthroughs', () => db.walkthroughs.toArray());
  bind('dayResets', () => db.dayResets.toArray());
  bind('wins', () => db.wins.toArray());
  bind('staff', () => db.staff.toArray());
  bind('absences', () => db.absences.toArray());
  bind('resources', () => db.resources.toArray());
  bind('bookings', () => db.bookings.toArray());
  bind('alertStates', () => db.alertStates.toArray());
  bind('meta', async () => Object.fromEntries((await db.meta.toArray()).map((r) => [r.key, r.value])));
}

export function alertPrefs() {
  const saved = live.meta.alertPrefs || {};
  return { ...DEFAULT_ALERT_PREFS, ...saved, categories: { ...DEFAULT_ALERT_PREFS.categories, ...(saved.categories || {}) } };
}

/** Everything the briefing needs, computed fresh from current records. */
export function computeBriefing(today, nowMin, view) {
  const alerts = evaluate({
    tasks: live.tasks,
    commitments: live.commitments,
    specialDays: live.specialDays,
    dayResets: live.dayResets,
    walkthroughs: live.walkthroughs,
    schedules: live.schedules,
    overrides: live.overrides,
    pattern: live.meta.weeklyPattern || DEFAULT_PATTERN,
    lastBackupAt: live.meta.lastBackupAt,
    staff: live.staff,
    absences: live.absences,
    resources: live.resources,
    bookings: live.bookings,
    holidays: live.meta.holidayPrefs?.enabled !== false,
  }, { today, nowMin }, alertPrefs());
  const { visible, hidden } = applyResponses(alerts, live.alertStates, new Date().toISOString());
  return { groups: groupAlerts(visible, view), hiddenCount: groupAlerts(hidden, view) };
}
