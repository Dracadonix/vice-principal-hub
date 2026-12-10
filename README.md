# Daily command center (personal project)

A small offline web app for organizing a school administrator's day: tasks,
calendar, bell schedules, notes and a few wellbeing touches. It's a personal
gift project, not an official product of any school or district.

## Run it on a computer

You need Node.js 20 or newer.

```
npm install
npm run dev          # preview at http://localhost:5173
npm run build        # makes the dist/ folder to publish
npm test             # logic tests
npm run test:e2e     # browser tests (run npm run build first)
```

## Publish it

Any static host works. A GitHub Pages workflow is in `.github/workflows/pages.yml`.
To use the app offline on a phone or tablet, open it in Safari, tap Share, then
**Add to Home Screen**.

## Project structure

```
src/
  App.svelte     app shell and navigation
  app/           routes and shared app state
  dashboard/     home screen
  modules/       one folder per feature
  awareness/     read-only rules that build the daily briefing
  data/          local database and saving functions
  backup/        export, validation and restore
  ui/            small shared components
  app.css        styles
tests/unit       logic tests (Vitest)
tests/e2e        browser tests (Playwright)
```

## Data and privacy

Everything is stored only in the browser on the device (IndexedDB). There is
no server, account or tracking, and nothing is sent anywhere. Backups are a
single JSON file that you download and restore yourself. Don't enter
confidential student information.

## Releases

The current version is in `package.json`. Every release:

1. Bump the version in `package.json`.
2. Add the notes to the top of `CHANGELOG.md` and to `src/app/releases.js` (the in-app What's new page). A unit test fails if the three don't match.
3. Update this README if anything here changed.

## Older devices and troubleshooting

- The build targets Safari 14 and up, with fallbacks for `structuredClone` and `crypto.randomUUID` in `src/polyfills.js`.
- If the app can't load or start, a plain script in `index.html` shows a "couldn't start" card with Try again and details (error, whether the code loaded, storage, address, browser). A screenshot of that card is enough to diagnose most problems.
- Devices that visited before keep a cached copy, so check a new deploy in a private window.

## Calendar files and holidays

- Calendar → Import a calendar (.ics) reads files exported from Google, Apple or Outlook. Events are matched by UID so importing again makes no copies; past events are skipped and deleted ones aren't brought back. Common repeating rules are expanded six months ahead.
- Export writes a standard .ics file (times in UTC). On iPhone and iPad, opening a single-event file offers "Add to Calendar".
- US holidays come from offline rules in `src/data/holidays.js`. Holidays that follow lunar calendars are left out rather than guessed.

## Day times and care

- Settings → Your day sets morning start, evening start and an optional bedtime (`src/modules/care/daytimes.js`). Evening mode runs until the next morning; Day Reset after midnight belongs to the previous day.
- The focus timer stores its end time in localStorage, so it keeps counting across screens. Its chime is generated with the Web Audio API (no sound files).

## Look and feel

- Settings → Look and feel: campus colours (default) or a calm theme from `src/modules/care/looks.js`. A unit test keeps every theme at 4.5:1 contrast or better.
- Birthday mode reads the date from Settings only, so nothing personal is in the code.

## Shortcuts and weather

- The web manifest has shortcuts for Quick capture (`#/capture`), Circle Back, Calendar and Day Reset. Android and desktop show them; iPhone doesn't support them.
- Weather is optional and off by default. It uses Open-Meteo (free, no key) with the location rounded to about 10 km, and caches the last forecast for offline use.
