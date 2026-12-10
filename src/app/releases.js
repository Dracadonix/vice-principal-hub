// Release notes shown on the What's new page. Keep in step with CHANGELOG.md
// and the version in package.json (a unit test checks all three match).
import { version } from '../../package.json';

export const VERSION = version;

export const RELEASES = [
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
