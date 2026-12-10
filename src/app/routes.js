// Recipient navigation. Only features listed here can be reached.
// Routes marked `tool` live on the Tools page instead of the main menu.
// Routes marked `phone` appear in the phone's bottom bar; the rest go under More.
import Dashboard from '../dashboard/Dashboard.svelte';
import Tasks from '../modules/tasks/Tasks.svelte';
import Calendar from '../modules/calendar/Calendar.svelte';
import Walkthroughs from '../modules/walkthroughs/Walkthroughs.svelte';
import CheckIn from '../modules/checkin/CheckIn.svelte';
import Students from '../modules/students/Students.svelte';
import Reset from '../modules/reset/Reset.svelte';
import Perspective from '../modules/perspective/Perspective.svelte';
import Settings from '../modules/settings/Settings.svelte';
import Wins from '../modules/wins/Wins.svelte';
import Tools from '../modules/tools/Tools.svelte';
import ShoutOuts from '../modules/shoutouts/ShoutOuts.svelte';
import Runbooks from '../modules/runbooks/Runbooks.svelte';
import Templates from '../modules/templates/Templates.svelte';
import Resources from '../modules/resources/Resources.svelte';
import Randomizer from '../modules/randomizer/Randomizer.svelte';
import Meetings from '../modules/meetings/Meetings.svelte';
import Summary from '../modules/summary/Summary.svelte';
import Coverage from '../modules/coverage/Coverage.svelte';
import Duties from '../modules/duties/Duties.svelte';
import Focus from '../modules/care/Focus.svelte';
import WeeklyReview from '../modules/care/WeeklyReview.svelte';
import Capture from '../modules/capture/Capture.svelte';
import WhatsNew from '../modules/whatsnew/WhatsNew.svelte';

export const ROUTES = [
  { path: 'dashboard', phone: true, label: 'Today', icon: 'today', component: Dashboard },
  { path: 'tasks', phone: true, label: 'Circle Back', icon: 'circle-back', component: Tasks },
  { path: 'calendar', phone: true, label: 'Calendar', icon: 'calendar', component: Calendar },
  { path: 'walkthroughs', label: 'Walkthroughs', icon: 'clipboard', component: Walkthroughs },
  { path: 'check-in', phone: true, label: 'Check-In', icon: 'smile', component: CheckIn },
  { path: 'students', label: 'Student Corner', icon: 'play', component: Students },
  { path: 'reset', label: 'Day Reset', icon: 'moon', component: Reset },
  { path: 'wins', label: 'Wins Jar', icon: 'jar', component: Wins },
  { path: 'tools', label: 'Tools', icon: 'grid', component: Tools },
  { path: 'perspective', label: 'Perspective', icon: 'perspective', component: Perspective },
  { path: 'settings', label: 'Settings', icon: 'settings', component: Settings },
  { path: 'whats-new', label: "What's new", icon: 'gift', component: WhatsNew },
  // Reached from the home-screen shortcut (and Today), not the menu
  { path: 'capture', hidden: true, label: 'Quick capture', icon: 'plus', component: Capture },
  // Tools
  { path: 'focus', tool: true, label: 'Focus timer', icon: 'clock', blurb: 'One thing, for a set time, with a soft chime at the end.', component: Focus },
  { path: 'review', tool: true, label: 'Weekly review', icon: 'jar', blurb: 'Look back at your week and ahead at the next, with two optional questions.', component: WeeklyReview },
  { path: 'summary', tool: true, label: 'Weekly summary', icon: 'chart', blurb: 'The week at a glance for each campus: work done, what is open, what is next.', component: Summary },
  { path: 'templates', tool: true, label: 'Email templates', icon: 'mail', blurb: 'Fill-in-the-blank emails for families, teachers and staff. Copy or open in Mail.', component: Templates },
  { path: 'shout-outs', tool: true, label: 'Shout-outs', icon: 'star', blurb: 'Notice and celebrate good things. Make a card to print or hand over.', component: ShoutOuts },
  { path: 'meetings', tool: true, label: 'Meeting prep', icon: 'notes', blurb: 'Agendas, notes and action items that turn into Circle Back tasks.', component: Meetings },
  { path: 'coverage', tool: true, label: 'Absences and coverage', icon: 'users', blurb: 'Who is out, who is covering, and a fair way to spread coverage.', component: Coverage },
  { path: 'duties', tool: true, label: 'Duties and assignments', icon: 'rotate', blurb: 'Duty rotations that fill themselves in, and roles for events.', component: Duties },
  { path: 'rooms', tool: true, label: 'Rooms, testing and carts', icon: 'door', blurb: 'Book rooms, testing spaces and Chromebook carts, and catch double-bookings.', component: Resources },
  { path: 'groups', tool: true, label: 'Groups, seating and buddies', icon: 'shuffle', blurb: 'Random groups, seating charts and peer buddies, with keep-apart pairs.', component: Randomizer },
  { path: 'runbooks', tool: true, label: 'Drill runbooks', icon: 'shield', blurb: 'Your checklists for drills, with a timer and a log of each drill.', component: Runbooks },
];

export const NAV_ROUTES = ROUTES.filter((r) => !r.tool && !r.hidden);
export const TOOL_ROUTES = ROUTES.filter((r) => r.tool);

export function resolveRoute(hash) {
  const [, path = 'dashboard', arg = ''] = (hash || '').replace(/^#/, '').split('/');
  const route = ROUTES.find((r) => r.path === path) || ROUTES[0];
  return { route, arg: route.path === path ? arg : '' };
}
