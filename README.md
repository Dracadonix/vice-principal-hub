# Assistant Principal Assistant

(Repository name: vice-principal-hub. The internal storage name stays
`vice-principal-hub` so saved data and backups keep working.)

A personal daily command center for an assistant principal who works at two
campuses. It's an independent birthday project, not an official Hemet Unified
School District product.

## What's in this version

- **Today (dashboard):** a pinned note from Caden, a greeting, where she is
  today, A Little Perspective, the daily briefing (Needs attention, Coming up,
  Outstanding follow-ups, Looking ahead) and the bell schedule with the current
  period, time left and the next transition.
- **Campus view:** Cottonwood, Idyllwild or Both Campuses. Switching only
  changes what is shown. Records are never moved or changed.
- **Weekly pattern:** Idyllwild Monday to Wednesday and Cottonwood Thursday and
  Friday by default (editable). A one-day override changes a single date only.
- **Circle Back:** tasks grouped as Today / Urgent, Waiting on someone and Later.
- **Calendar:** meetings, duties, appointments, events and special days
  (minimum days, assemblies, delays, drills). Overlaps are flagged.
- **Walkthroughs:** classroom visit notes with ratings for routines, engagement,
  clarity and climate. "Create follow-up task" adds a linked Circle Back task.
- **Restorative Check-In:** a step-by-step reflection for kids about 7 to 9,
  with calm-down activities, a timer and an adult summary. Saved summaries
  never include names.
- **End-of-Day Reset:** capture thoughts, review open tasks, star up to three
  priorities for tomorrow and close the day. Once closed, the briefing and bell
  schedule tuck away until the next day. Priorities show up in the next
  morning's briefing.
- **A Little Perspective:** 172 messages in 8 categories. The dashboard shows a
  carousel with one message from each category per day, each with a short note.
- **Mindful moments:** a gentle prompt near the top of each hour while the app
  is open.
- **Greeting banner:** a rotating reminder that difficult people usually just
  don't know better yet (Marcus Aurelius, Epictetus, Seneca, Confucius and
  others), separate from A Little Perspective.
- **Wins Jar:** small good moments, saved and brought back on busy days.
- **Nudges:** hourly mindful moments, water, lunch, a moment for herself and a
  daily staff check-in. One at a time, at least 20 minutes apart.
- **Evening mode:** after 5 PM, or once she closes the day, the briefing and
  bell schedule fold away and "Your evening" shows ideas for the night.
- **Launch note:** a short disclaimer each time the app opens.
- **Tools:** email templates (fill in, copy or open in Mail; never sent or
  stored), weekly summary, meeting prep (action items become tasks), absences
  and coverage (fair suggestions), duties and event assignments, rooms /
  testing spaces / Chromebook carts (double-booking alerts), groups, seating
  and peer buddies, shout-outs, and drill runbooks with a timer and log.
- **Settings:** her name, weekly pattern, one-day changes, bell schedule editor,
  alert preferences, mindful moments, backup and restore.

## Run it on a computer

You need Node.js 20 or newer.

```
npm install
npm run dev          # preview at http://localhost:5173
npm run build        # makes the dist/ folder to publish
npm test             # logic tests
npm run test:e2e     # browser tests (run npm run build first)
```

## Publish it (free)

The repository is public and deploys to GitHub Pages on every push to `main`
(`.github/workflows/pages.yml` runs the tests, builds with the right base path
and publishes). The live app is at https://dracadonix.github.io/vice-principal-hub/.
Her data never goes into the repository; it stays on her device.

On her iPad, open the site in Safari, tap Share, then **Add to Home Screen**.
From then on, open it from the Home Screen icon. That keeps her data from being
cleared when Safari cleans up websites that haven't been visited for 7 days,
and it lets the app work offline.

## Project structure

```
src/
  App.svelte              app shell: header, campus view, navigation
  app/                    routes and shared app state (clock, view, toasts)
  dashboard/              Today screen
  modules/                one folder per feature (tasks, calendar, walkthroughs, checkin,
                          reset, perspective, mindful, settings)
  awareness/              briefing helpers and the awareness engine (read-only, never changes data)
  data/                   database, campus rules, dates, saving functions, first-run setup
  backup/backup.js        export, validation and restore
  ui/                     small shared components
  app.css                 the design system (colors, type, spacing)
tests/unit                logic tests (Vitest)
tests/e2e                 browser tests (Playwright)
```

## Where data lives

- Everything is stored in this browser on this device (IndexedDB). Nothing is
  sent anywhere, and there is no account or server.
- The selected campus view is saved separately as a small preference (localStorage).
- Data does **not** sync between devices. Use backups to move or protect it.
- The database has a schema version. When the data format changes, an upgrade
  step carries existing data forward.

## Backups

Settings → Backup and restore.

- **Download backup** saves one `.json` file with everything.
- **Restore from a file** checks the file first. If it's the wrong file, damaged,
  or from a newer version, it's rejected and nothing changes.
- You choose **Add new records only** (nothing existing is overwritten) or
  **Replace everything**.
- Before any restore, a safety copy of the current data is saved automatically
  (the newest 3 are kept) and can be downloaded.

## The awareness engine

The daily briefing is built by plain rules in `src/awareness/briefing.js` from
the records already saved: overdue tasks, high-priority tasks due today,
overlapping commitments, today's commitments, tasks due soon, waiting
follow-ups, tomorrow's campus change and the week ahead. It only reads data.
Dismiss and snooze arrive in Milestone 3.

## Bell schedules

Regular-day (Mon, Tue, Thu, Fri) and Wednesday early-release schedules for
Grades 1–2, Grades 3–5 and Middle school are set up for both campuses on first
run. Minimum days and other special schedules can be added in Settings. Each one applies to the days that
are ticked.

## Kind Words

Not part of this version. It's built separately and stays hidden until the
owner decides to reveal it.

## Privacy

Use fictional data while testing. Don't store real student names, IEP or 504
information, discipline records or private parent communications. Any school
use beyond this personal project would need district approval and a privacy
review.
