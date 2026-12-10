// Recipient navigation. Only features listed here can be reached.
import Dashboard from '../dashboard/Dashboard.svelte';
import Tasks from '../modules/tasks/Tasks.svelte';
import Calendar from '../modules/calendar/Calendar.svelte';
import Walkthroughs from '../modules/walkthroughs/Walkthroughs.svelte';
import CheckIn from '../modules/checkin/CheckIn.svelte';
import Reset from '../modules/reset/Reset.svelte';
import Perspective from '../modules/perspective/Perspective.svelte';
import Settings from '../modules/settings/Settings.svelte';

export const ROUTES = [
  { path: 'dashboard', phone: true, label: 'Today', icon: 'today', component: Dashboard },
  { path: 'tasks', phone: true, label: 'Circle Back', icon: 'circle-back', component: Tasks },
  { path: 'calendar', phone: true, label: 'Calendar', icon: 'calendar', component: Calendar },
  { path: 'walkthroughs', label: 'Walkthroughs', icon: 'clipboard', component: Walkthroughs },
  { path: 'check-in', phone: true, label: 'Check-In', icon: 'smile', component: CheckIn },
  { path: 'reset', label: 'Day Reset', icon: 'moon', component: Reset },
  { path: 'perspective', label: 'Perspective', icon: 'perspective', component: Perspective },
  { path: 'settings', label: 'Settings', icon: 'settings', component: Settings },
];

export function resolveRoute(hash) {
  const [, path = 'dashboard', arg = ''] = (hash || '').replace(/^#/, '').split('/');
  const route = ROUTES.find((r) => r.path === path) || ROUTES[0];
  return { route, arg: route.path === path ? arg : '' };
}
