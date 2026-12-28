# Changelog

All notable changes, newest first. The in-app What's new page shows the same notes.

## 0.7.0 (2026-12-28): A lot more perspective

- A Little Perspective grew from 172 messages to 594: 70 in each everyday category, 83 philosophy, 91 proverbs (Spanish added). Existing ids are unchanged, so favorites and history carry over.
- The set shown on each open now skips anything seen in the last 30 opens (was 8).

## 0.6.0 (2026-12-10): Little conveniences

- Welcome tour (three steps with Skip, Back, Next) for brand-new installs only; it asks for morning and evening times. Replay from Settings.
- Quick capture route (`#/capture`) with the input focused; web-manifest shortcuts for Quick capture, Circle Back, Calendar and Day Reset (Android and desktop; not iPhone).
- Optional weather from Open-Meteo (free, no key): off by default, location rounded to 0.1° (about 10 km), cached hourly and shown offline, °F/°C by region, umbrella heads-up.

## 0.5.0 (2026-12-10): Colours, seasons and celebrations

- Calm colour themes (Sage, Sea, Lavender, Rose, Clay) alongside the default campus colours. A unit test checks 4.5:1 contrast for each against cards, the page background, highlights and button text.
- Season label next to the date (meteorological seasons, northern or southern hemisphere).
- Birthday mode (set in Settings; nothing personal in the code): a card on the day and confetti once a year, skipped with reduced motion. Feb 29 is celebrated on Feb 28 in other years.
- Weekly review (Tools, and a Sunday card on Today): tasks done, wins, check-ins, the week ahead, two optional questions saved on the device.

## 0.4.0 (2026-12-10): Your day, your times

- Settings → Your day: morning start, evening start and optional bedtime, as 30-minute lists (no iPad time boxes). Older saved evening hours carry over.
- Greeting follows her times; evening mode runs from evening until the next morning; Day Reset after midnight closes the previous day.
- Bedtime wind-down card on Today in the 45 minutes before bedtime (works across midnight).
- Daily journal prompt on Day Reset.
- Focus timer (Tools) with a soft chime made on the device; keeps time while she switches screens.

## 0.3.0 (2026-12-10): Planning helpers

- Repeating tasks (daily, school days, weekly, monthly): ticking moves the task to its next date; a late tick never leaves it overdue.
- Next up card on Today, and up to three countdowns from events marked "Count down to this on Today".
- US public holidays and observances, from offline rules (fixed dates, nth weekday, Easter offsets, observed weekdays). Lunar-calendar holidays are left out rather than guessed. Holiday tomorrow feeds Looking ahead. Off switch in Settings.
- Calendar import (.ics) with no duplicates (matched by UID), past events skipped, deleted events not brought back, common repeating rules expanded for six months. Export all, or one event ("Add to my phone's calendar", offered after saving).

## 0.2.0 (2026-12-10): Sturdier on every device

- Builds for older iPhones and iPads (Safari 14 and up), with fallbacks for `structuredClone` and `crypto.randomUUID`.
- A start-up safety net in `index.html` shows a "couldn't start" card with Try again and diagnostic details instead of a blank page.
- Date and time inputs stay inside their cards on iPad and iPhone Safari.
- Quick-add inputs clear before saving, and saves to the same record are queued.
- New What's new page with a "New" marker until it's opened.
- New tests: every screen in the phone's language and time zone (no console errors), accessibility basics, quote attributions.

## 0.1.0 (2026-12-10): First version

- Today, Circle Back, Calendar, Walkthroughs, Restorative Check-In, Student Corner, Day Reset, Wins Jar, Tools and A Little Perspective.
