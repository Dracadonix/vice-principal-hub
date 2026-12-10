# Changelog

All notable changes, newest first. The in-app What's new page shows the same notes.

## 0.2.0 (2026-12-10): Sturdier on every device

- Builds for older iPhones and iPads (Safari 14 and up), with fallbacks for `structuredClone` and `crypto.randomUUID`.
- A start-up safety net in `index.html` shows a "couldn't start" card with Try again and diagnostic details instead of a blank page.
- Date and time inputs stay inside their cards on iPad and iPhone Safari.
- Quick-add inputs clear before saving, and saves to the same record are queued.
- New What's new page with a "New" marker until it's opened.
- New tests: every screen in the phone's language and time zone (no console errors), accessibility basics, quote attributions.

## 0.1.0 (2026-12-10): First version

- Today, Circle Back, Calendar, Walkthroughs, Restorative Check-In, Student Corner, Day Reset, Wins Jar, Tools and A Little Perspective.
