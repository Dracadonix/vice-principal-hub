// Release notes shown on the What's new page. Keep in step with CHANGELOG.md
// and the version in package.json (a unit test checks all three match).
import { version } from '../../package.json';

export const VERSION = version;

export const RELEASES = [
  {
    version: '0.7.0',
    date: '2026-12-28',
    title: 'A lot more perspective',
    notes: [
      'A Little Perspective grew from 172 messages to 594, with at least 70 in every category.',
      'New proverbs from Spanish join the Chinese and Japanese ones.',
      'Messages take much longer to come around again: nothing repeats within your last 30 visits.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-10',
    title: 'Little conveniences',
    notes: [
      'A short welcome tour for new installs (you can replay it from Settings).',
      'Quick capture: one box to jot something down; it lands in Circle Back.',
      'Home-screen shortcuts on Android and computers: Quick capture, Circle Back, Calendar and Day Reset. (iPhone doesn\'t support these.)',
      'Optional weather on Today, with an "umbrella tomorrow" heads-up. Off unless you turn it on in Settings.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-10',
    title: 'Colours, seasons and celebrations',
    notes: [
      'Calm colour themes (Sage, Sea, Lavender, Rose, Clay) in Settings, or keep the campus colours.',
      'A small season label next to the date, for either hemisphere.',
      'Birthday mode: set your birthday in Settings, and on the day Today shows a card and a little confetti (once a year).',
      'Weekly review: on Sundays, Today offers a look back at your week and ahead at the next, with two optional questions. It\'s also in Tools any day.',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-10',
    title: 'Your day, your times',
    notes: [
      'Tell the app when your morning and evening start (Settings, Your day). The greeting follows them, and evening mode now lasts until the next morning.',
      'Closing the day after midnight still counts for the day before.',
      'Optional bedtime: in the 45 minutes before it, a quiet wind-down card with a breathing circle shows on Today.',
      'A daily journal prompt on Day Reset, with "Another one" if it doesn\'t fit.',
      'Focus timer in Tools: pick a length, and a soft chime plays at the end.',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-10',
    title: 'Planning helpers',
    notes: [
      'Repeating tasks: daily, school days, weekly or monthly. Ticking one off moves it to its next date.',
      'A "Next up" card on Today shows what is coming and how long until it starts.',
      'Countdowns: tick "Count down to this on Today" on an event, and Today shows up to three.',
      'US holidays on the calendar, with a heads-up the day before a public holiday. You can turn them off in Settings.',
      'Import a calendar file (.ics) from Google, Apple or Outlook without making copies, and export yours. After saving an event you can add it to your phone\'s calendar.',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-10',
    title: 'Sturdier on every device',
    notes: [
      'Works on older iPhones and iPads (back to iOS 14).',
      'If the app ever can\'t start, you see a friendly card with a Try again button instead of a blank page.',
      'Date and time boxes no longer stick out of their cards on iPad and iPhone.',
      'Typing quickly in the Wins Jar or meeting action items no longer loses an entry, and two quick edits to the same item can\'t overwrite each other.',
      'This What\'s new page, so you can see what changed.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-10',
    title: 'Happy birthday!',
    notes: ['The first version: Today, Circle Back, Calendar, Walkthroughs, Check-In, Student Corner, Day Reset, Wins Jar, Tools and Perspective.'],
  },
];

const SEEN_KEY = 'apa.seenVersion';
export function hasUnseenRelease() {
  try { return localStorage.getItem(SEEN_KEY) !== VERSION; } catch { return false; }
}
export function markReleaseSeen() {
  try { localStorage.setItem(SEEN_KEY, VERSION); } catch { /* storage blocked */ }
}
