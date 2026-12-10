// App-wide reactive state: the clock, the campus *view*, and toasts.
// The view is a display preference only; it is never written into records.
import { toISODate, nowMinutes } from '../data/dates.js';
import { loadPrefs, savePrefs } from '../data/prefs.js';
import { VIEWS } from '../data/campus.js';

const prefs = loadPrefs();

export const app = $state({
  today: toISODate(),
  nowMin: nowMinutes(),
  view: VIEWS.includes(prefs.view) ? prefs.view : null,
  route: 'dashboard',
  routeArg: '',
  toasts: [],
});

// Small reactive flags the shell reads (e.g. the "New" marker for What's new).
import { hasUnseenRelease } from './releases.js';
export const seen = $state({ release: hasUnseenRelease() });
export const ui = $state({ disclaimerOpen: false });

export function tick() {
  app.today = toISODate();
  app.nowMin = nowMinutes();
}

export function setView(view) {
  if (!VIEWS.includes(view)) return;
  app.view = view;
  savePrefs({ ...loadPrefs(), view });
}

let toastId = 0;
export function toast(text, kind = 'ok') {
  const id = ++toastId;
  app.toasts = [...app.toasts, { id, text, kind }];
  setTimeout(() => { app.toasts = app.toasts.filter((t) => t.id !== id); }, kind === 'error' ? 6000 : 3000);
}

export function go(route, arg = '') {
  location.hash = arg ? `#/${route}/${arg}` : `#/${route}`;
}
