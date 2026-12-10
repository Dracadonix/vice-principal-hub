// Recipient navigation. Only features listed here can be reached.
// Routes marked `tool` live on the Tools page instead of the main menu.
// Routes marked `phone` appear in the phone's bottom bar; the rest go under More.
import Dashboard from '../dashboard/Dashboard.svelte';
import Tasks from '../modules/tasks/Tasks.svelte';
import Calendar from '../modules/calendar/Calendar.svelte';
import Walkthroughs from '../modules/walkthroughs/Walkthroughs.svelte';
import CheckIn from '../modules/checkin/CheckIn.svelte';
import Reset from '../modules/reset/Reset.svelte';
import Perspective from '../modules/perspective/Perspective.svelte';
import Settings from '../modules/settings/Settings.svelte';
import Wins from '../modules/wins/Wins.svelte';
import Tools from '../modules/tools/Tools.svelte';
import ShoutOuts from '../modules/shoutouts/ShoutOuts.svelte';
import Runbooks from '../modules/runbooks/Runbooks.svelte';

export const ROUTES = [
  { path: 'dashboard', phone: true, label: 'Today', icon: 'today', component: Dashboard },
  { path: 'tasks', phone: true, label: 'Circle Back', icon: 'circle-back', component: Tasks },
  { path: 'calendar', phone: true, label: 'Calendar', icon: 'calendar', component: Calendar },
  { path: 'walkthroughs', label: 'Walkthroughs', icon: 'clipboard', component: Walkthroughs },
  { path: 'check-in', phone: true, label: 'Check-In', icon: 'smile', component: CheckIn },
  { path: 'reset', label: 'Day Reset', icon: 'moon', component: Reset },
  { path: 'wins', label: 'Wins Jar', icon: 'jar', component: Wins },
  { path: 'tools', label: 'Tools', icon: 'grid', component: Tools },
  { path: 'perspective', label: 'Perspective', icon: 'perspective', component: Perspective },
  { path: 'settings', label: 'Settings', icon: 'settings', component: Settings },
  // Tools
  { path: 'shout-outs', tool: true, label: 'Shout-outs', icon: 'star', blurb: 'Notice and celebrate good things. Make a card to print or hand over.', component: ShoutOuts },
  { path: 'runbooks', tool: true, label: 'Drill runbooks', icon: 'shield', blurb: 'Your checklists for drills, with a timer and a log of each drill.', component: Runbooks },
];

export const NAV_ROUTES = ROUTES.filter((r) => !r.tool);
export const TOOL_ROUTES = ROUTES.filter((r) => r.tool);

export function resolveRoute(hash) {
  const [, path = 'dashboard', arg = ''] = (hash || '').replace(/^#/, '').split('/');
  const route = ROUTES.find((r) => r.path === path) || ROUTES[0];
  return { route, arg: route.path === path ? arg : '' };
}
