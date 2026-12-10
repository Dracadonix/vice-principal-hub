import { test, expect } from '@playwright/test';

// Thursday 2026-12-10, 9:05 AM Pacific: a Cottonwood day.
const NOW = new Date('2026-12-10T09:05:00-08:00');

// The once-per-launch disclaimer is tested on its own; skip it elsewhere.
test.beforeEach(async ({ page }, info) => {
  if (!info.title.includes('disclaimer')) await page.addInitScript(() => sessionStorage.setItem('apa.disclaimerSeen', '1'));
  // Keep nudges out of the way except in the tests about them.
  // The welcome tour is for brand-new installs; it has its own test.
  if (!info.title.includes('welcome tour')) await page.addInitScript(() => { if (!localStorage.getItem('apa.tour')) localStorage.setItem('apa.tour', 'done'); });
  if (!/mindful|nudge/.test(info.title)) await page.addInitScript(() => localStorage.setItem('apa.nudges', JSON.stringify({ lastAt: 4102444800000 })));
});

async function open(page, path = '/') {
  await page.clock.install({ time: NOW });
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

async function allRecords(page) {
  return page.evaluate(() => new Promise((resolve) => {
    const req = indexedDB.open('vice-principal-hub');
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(['tasks', 'commitments'], 'readonly');
      const out = {};
      let left = 2;
      for (const name of ['tasks', 'commitments']) {
        const r = tx.objectStore(name).getAll();
        r.onsuccess = () => { out[name] = r.result; if (--left === 0) resolve(out); };
      }
    };
  }));
}

test('dashboard answers where she is and shows the briefing', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
  await expect(page.locator('.pinned-note')).toContainText('"Happy Birthday Mom, I love you, Hope this helps"');
  await expect(page.locator('.pinned-note')).toContainText('-Caden');
  for (const v of ['Idyllwild', 'Both Campuses', 'Cottonwood']) {
    await page.getByRole('radio', { name: v }).click();
    await expect(page.locator('.pinned-note')).toBeVisible();
  }
  await expect(page.locator('.hero-campus')).toHaveText('Cottonwood');
  await expect(page.locator('.hero-grace cite')).not.toBeEmpty(); // a "they don't know better yet" reminder
  await expect(page.getByText('A Little Perspective')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Cottonwood' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.track').first()).toContainText('Grades 1–2');
  await expect(page.locator('.track').first()).toContainText('Block 1');
  await expect(page.locator('.track')).toHaveCount(3);
  await expect(page.locator('.next-transition')).toContainText('Next transition:');
  await expect(page.locator('.next-transition')).toContainText('9:39 AM');
  await page.locator('.track').first().click();
  await expect(page.locator('.periods li.now')).toContainText('Block 1');
  await expect(page.locator('.periods li.now')).toContainText('Now');
  await page.screenshot({ path: 'test-results/screens/bell-highlight.png' });
});

test('Wednesday uses the early-release schedules', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-09T12:30:00-08:00') });
  await page.goto('/');
  await expect(page.locator('.hero-campus')).toHaveText('Idyllwild');
  await expect(page.locator('.track')).toHaveCount(3);
  await expect(page.locator('.track').first()).toContainText('Grades 1–2');
  await expect(page.locator('.track').first()).toContainText('Lunch');
});

test('any weekday schedule can be previewed', async ({ page }) => {
  await open(page); // Thursday
  await page.getByRole('button', { name: 'Wed', exact: true }).click();
  await expect(page.locator('.periods')).toHaveCount(0); // groups start collapsed
  await page.locator('.track').first().click();
  await expect(page.locator('.periods').first()).toContainText('1:01 PM');
  await page.locator('.track').first().click();
  await expect(page.locator('.periods')).toHaveCount(0);
  await page.getByRole('button', { name: 'Thu (today)' }).click();
  await expect(page.locator('.track').first()).toContainText('Block 1');
});

test('a mindful moment appears at the top of the hour', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-10T10:01:00-08:00') });
  await page.goto('/');
  await expect(page.getByText('A mindful moment')).toBeVisible();
  await page.getByRole('button', { name: 'Breathe with me' }).click();
  await page.screenshot({ path: 'test-results/screens/mindful.png' });
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('A mindful moment')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.hero-campus')).toBeVisible();
  await expect(page.getByText('A mindful moment')).toHaveCount(0); // once per hour
});

test('one-day campus override changes today only', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: "Change today's campus" }).click();
  await page.locator('#override').selectOption('idyllwild');
  await expect(page.locator('.hero-campus')).toHaveText('Idyllwild');
  await page.goto('/#/settings');
  await expect(page.getByLabel('Thursday')).toHaveValue('cottonwood');
  await page.goto('/');
  await expect(page.locator('.hero-campus')).toHaveText('Idyllwild');
});

test('records persist, filter by campus, and the view never changes them', async ({ page }) => {
  await open(page, '/#/tasks');
  for (const [title, campus] of [['CW task', 'cottonwood'], ['IW task', 'idyllwild'], ['Shared task', 'shared']]) {
    await page.getByRole('button', { name: '+ New task' }).click();
    await page.getByLabel('Title').fill(title);
    await page.locator('#task-campus').selectOption(campus);
    await page.getByLabel('Due date').fill('2026-12-01');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.task-title', { hasText: title })).toBeVisible().catch(() => {});
  }
  const before = await allRecords(page);
  expect(before.tasks).toHaveLength(3);

  await page.getByRole('radio', { name: 'Idyllwild' }).click();
  await expect(page.locator('.task-title')).toHaveCount(2);
  expect((await page.locator('.task-title').allTextContents()).sort()).toEqual(['IW task', 'Shared task']);
  await page.getByRole('radio', { name: 'Cottonwood' }).click();
  await expect(page.locator('.task-title')).toHaveCount(2);
  expect((await page.locator('.task-title').allTextContents()).sort()).toEqual(['CW task', 'Shared task']);
  await page.getByRole('radio', { name: 'Both Campuses' }).click();
  await expect(page.locator('.task-title')).toHaveCount(3);

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Both Campuses' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.task-title')).toHaveCount(3);
  expect(await allRecords(page)).toEqual(before);

  await page.goto('/#/dashboard');
  await expect(page.getByText('Overdue: CW task')).toBeVisible();
  await expect(page.getByText('Overdue: IW task')).toBeVisible();
});

test('alerts can be snoozed, dismissed and handled without changing the task', async ({ page }) => {
  await open(page, '/#/tasks');
  await page.getByRole('button', { name: '+ New task' }).click();
  await page.getByLabel('Title').fill('Order library books');
  await page.locator('#task-campus').selectOption('cottonwood');
  await page.getByLabel('Due date').fill('2026-12-01');
  await page.getByRole('button', { name: 'Save' }).click();
  const before = await allRecords(page);
  await page.goto('/#/dashboard');
  await expect(page.locator('.bell-count')).toHaveText('1');
  const item = page.locator('.alert', { hasText: 'Overdue: Order library books' });
  await item.getByRole('button', { name: /Options for/ }).click();
  await item.getByRole('button', { name: /Snooze/ }).click();
  await expect(page.getByText('Overdue: Order library books')).toHaveCount(0);
  await expect(page.locator('.hidden-note')).toContainText('1 snoozed or dismissed');
  await page.clock.fastForward('01:05:00');
  await page.reload();
  await expect(page.getByText('Overdue: Order library books')).toBeVisible();
  await page.locator('.alert', { hasText: 'Order library books' }).getByRole('button', { name: /Options for/ }).click();
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.getByText('Overdue: Order library books')).toHaveCount(0);
  expect(await allRecords(page)).toEqual(before); // the task itself was never touched
  // Editing the task's due date brings the alert back, updated.
  await page.goto(`/#/tasks/${before.tasks[0].id}`);
  await page.getByLabel('Due date').fill('2026-12-03');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('/#/dashboard');
  await expect(page.getByText('Overdue: Order library books')).toBeVisible();
});

test('no Kind Words anywhere in the recipient app', async ({ page }) => {
  await open(page);
  for (const path of ['/#/dashboard', '/#/tasks', '/#/calendar', '/#/perspective', '/#/settings', '/#/kind-words', '/#/kindwords', '/#/studio']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const html = await page.content();
    expect(html.toLowerCase()).not.toContain('kind words');
  }
  await page.goto('/#/kind-words');
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
});

test('backup downloads, and a bad file is rejected without changes', async ({ page }) => {
  await open(page, '/#/calendar');
  await page.getByRole('button', { name: '+ New commitment' }).click();
  await page.getByLabel('Title').fill('Staff meeting');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('/#/settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download backup' }).click()]);
  expect(dl.suggestedFilename()).toMatch(/^ap-assistant-backup-.*\.json$/);
  const before = await allRecords(page);

  await page.locator('input[type=file]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"something-else"}') });
  await expect(page.getByText("This file can't be restored.")).toBeVisible();
  expect(await allRecords(page)).toEqual(before);

  const good = JSON.parse(await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8'));
  good.data.commitments[0].title = 'Changed in file';
  await page.locator('input[type=file]').setInputFiles({ name: 'good.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(good)) });
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(page.getByText(/already existed and were left alone/)).toBeVisible();
  expect((await allRecords(page)).commitments[0].title).toBe('Staff meeting');
  await expect(page.getByText('Safety copies')).toBeVisible();
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Assistant Principal Assistant').first()).toBeVisible();
  await expect(page.getByText('A Little Perspective')).toBeVisible();
  await page.goto('/#/tasks');
  await expect(page.getByRole('heading', { name: 'Circle Back' })).toBeVisible();
});

for (const [name, size] of [['tablet-landscape', { width: 1180, height: 820 }], ['tablet-portrait', { width: 820, height: 1180 }], ['phone', { width: 390, height: 844 }]]) {
  test(`layout screenshot: ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page);
    await page.evaluate(() => new Promise((r) => {
      const req = indexedDB.open('vice-principal-hub');
      req.onsuccess = () => {
        const tx = req.result.transaction(['tasks', 'commitments', 'meta'], 'readwrite');
        const now = new Date().toISOString();
        tx.objectStore('meta').put({ key: 'profile', value: { name: 'Mom' } });
        tx.objectStore('tasks').put({ id: 's1', title: 'Send attendance letters', campus: 'cottonwood', status: 'open', priority: 'normal', dueDate: '2026-12-08', category: 'Paperwork', createdAt: now, updatedAt: now });
        tx.objectStore('tasks').put({ id: 's2', title: 'Projector in Room 4', campus: 'shared', status: 'waiting', waitingOn: 'IT', followUpDate: '2026-12-10', category: 'Facilities', createdAt: now, updatedAt: now });
        tx.objectStore('commitments').put({ id: 'k1', title: 'Grade-level meeting', campus: 'cottonwood', date: '2026-12-10', start: '14:45', end: '15:30', kind: 'meeting', createdAt: now, updatedAt: now });
        tx.objectStore('commitments').put({ id: 'k2', title: 'Winter program', campus: 'idyllwild', date: '2026-12-15', start: '09:00', end: '10:00', kind: 'event', createdAt: now, updatedAt: now });
        tx.oncomplete = r;
      };
    }));
    await page.reload();
    await expect(page.locator('.briefing').getByText('Grade-level meeting')).toBeVisible();
    await page.screenshot({ path: `test-results/screens/${name}.png`, fullPage: true });
    await page.getByRole('radio', { name: 'Idyllwild' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'idyllwild');
    await page.screenshot({ path: `test-results/screens/${name}-idyllwild.png`, fullPage: true });
  });
}

test('A Little Perspective cycles through one message per category', async ({ page }) => {
  await open(page);
  const card = page.locator('.perspective-card');
  await expect(card.getByRole('tab')).toHaveCount(8);
  const first = await card.locator('blockquote').innerText();
  const cat1 = await card.locator('.persp-cat').innerText();
  await card.getByRole('button', { name: 'Next message' }).click();
  await expect(card.locator('blockquote')).not.toHaveText(first);
  await expect(card.locator('.persp-cat')).not.toHaveText(cat1);
  await expect(card.locator('.msg-reflect')).toBeVisible();
  await card.getByRole('button', { name: 'Previous message' }).click();
  await expect(card.locator('blockquote')).toHaveText(first);
  await card.getByRole('button', { name: 'Previous message' }).click();
  await expect(card.getByRole('tab').nth(7)).toHaveAttribute('aria-selected', 'true');
});

test('the sidebar stays in place while the page scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 700 });
  await open(page);
  const before = await page.locator('nav.nav').boundingBox();
  await page.mouse.wheel(0, 1200);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  const after = await page.locator('nav.nav').boundingBox();
  expect(Math.round(after.y)).toBe(Math.round(before.y));
  await expect(page.getByRole('link', { name: 'Settings' })).toBeInViewport();
});

test('a walkthrough creates a linked Circle Back task', async ({ page }) => {
  await open(page, '/#/walkthroughs');
  await page.getByRole('button', { name: '+ New walkthrough' }).click();
  await page.getByLabel('Room (optional)').fill('14');
  await page.getByRole('radiogroup', { name: 'Student engagement' }).getByRole('radio', { name: 'Strong' }).click();
  await page.getByLabel('Follow-up opportunities').fill('Ask about the reading center rotation');
  await page.getByRole('button', { name: 'Create follow-up task' }).click();
  await expect(page.getByText('Linked tasks')).toBeVisible();
  await page.getByRole('button', { name: /Follow up: walkthrough in Room 14/ }).click();
  await expect(page).toHaveURL(/#\/tasks\//);
  await expect(page.getByLabel('Description')).toHaveValue('Ask about the reading center rotation');
  await page.getByRole('button', { name: 'Open walkthrough' }).click();
  await expect(page.getByLabel('Room (optional)')).toHaveValue('14');
  await page.reload();
  await expect(page.getByLabel('Room (optional)')).toHaveValue('14');
});

test('closing the day gently tucks away the briefing and bells', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-10T15:30:00-08:00') });
  await page.goto('/#/tasks/new');
  await page.getByLabel('Title').fill('Order library books');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: /^Order library books/ })).toBeVisible(); // saved and back on the list
  await page.goto('/#/dashboard');
  await page.getByRole('button', { name: /Close your day/ }).click();
  await expect(page.getByRole('heading', { name: 'End-of-Day Reset' })).toBeVisible();
  await page.getByLabel('Thoughts from today').fill('Long day, good kids.');
  await page.getByRole('button', { name: 'Priority for tomorrow: Order library books' }).click();
  await page.getByRole('button', { name: 'Close the day' }).click();
  await expect(page.locator('.evening-closed')).toContainText('You closed out today');
  await expect(page.locator('.evening')).toContainText('Order library books');
  await expect(page.locator('.tuck')).toHaveClass(/tucked/);
  await expect(page.getByRole('heading', { name: 'Your evening' })).toBeVisible(); // straight into the evening, even at 3:30
  await expect(page.getByRole('heading', { name: 'Daily briefing' })).not.toBeInViewport();
  await expect(page.locator('.pinned-note')).toBeVisible();
  await expect(page.locator('.perspective-card')).toBeVisible();
  await page.getByRole('button', { name: /Work stuff, done for today/ }).click();
  await expect(page.locator('.tuck')).not.toHaveClass(/tucked/);
  await page.reload();
  await expect(page.locator('.tuck')).toHaveClass(/tucked/);
  await page.goto('/#/reset');
  await page.getByRole('button', { name: 'Reopen the day' }).click();
  await page.goto('/#/dashboard');
  await expect(page.locator('.tuck')).not.toHaveClass(/tucked/);
  await expect(page.getByRole('heading', { name: 'Daily briefing' })).toBeVisible();
});

test('restorative check-in walks through the steps and saves a summary without names', async ({ page }) => {
  await open(page, '/#/check-in');
  await page.getByRole('button', { name: "Let's start" }).click();
  await page.getByRole('button', { name: /Balloon breaths/ }).click();
  await expect(page.getByText(/filling a big balloon/)).toBeVisible();
  await page.getByRole('button', { name: '1 min' }).click();
  await expect(page.getByRole('timer')).toHaveText('1:00');
  await page.clock.runFor(3000);
  await expect(page.getByRole('timer')).toHaveText('0:57');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('textbox', { name: 'What happened' }).fill('Argued over the swing at recess.');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: /Frustrated/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: /Sad/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Take turns or share' }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: /Get a drink of water/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  const summary = page.locator('dl.summary');
  await expect(summary).toContainText('Argued over the swing');
  await expect(summary).toContainText('Frustrated');
  await expect(summary).toContainText('Take turns or share');
  await page.getByRole('button', { name: 'Save summary' }).click();
  await expect(page.getByRole('button', { name: "Let's start" })).toBeVisible();
  await page.getByRole('button', { name: /Show saved summaries \(1\)/ }).click();
  await expect(page.locator('.saved-checkins')).toContainText('Argued over the swing');
  const rec = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('vice-principal-hub'); r.onsuccess = () => { const q = r.result.transaction('checkIns').objectStore('checkIns').getAll(); q.onsuccess = () => res(q.result); }; }));
  expect(rec).toHaveLength(1);
  expect(Object.keys(rec[0])).not.toContain('studentName');
  expect(rec[0].campus).toBe('cottonwood');
});

test('phone navigation fits every section', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await open(page);
  for (const name of ['Today', 'Circle Back', 'Calendar', 'Check-In']) {
    await expect(page.getByRole('navigation').getByRole('link', { name })).toBeInViewport();
  }
  await page.getByRole('button', { name: 'More' }).click();
  for (const name of ['Walkthroughs', 'Day Reset', 'Perspective', 'Settings']) {
    await expect(page.getByRole('menuitem', { name })).toBeInViewport();
  }
  await page.screenshot({ path: 'test-results/now/phone-nav.png' });
  await page.getByRole('menuitem', { name: 'Day Reset' }).click();
  await expect(page.getByRole('heading', { name: 'End-of-Day Reset' })).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(0);
});

test('tools: shout-outs and drill runbooks', async ({ page }) => {
  await open(page, '/#/tools');
  await page.getByRole('button', { name: /Shout-outs/ }).click();
  await page.getByRole('button', { name: '+ New shout-out' }).click();
  await page.getByLabel('For').fill('Ms. Rivera');
  await page.getByRole('button', { name: /Thank you for covering/ }).click();
  await page.getByRole('button', { name: 'Make a card' }).click();
  await expect(page.locator('.shout-card')).toContainText('Ms. Rivera');
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.task-list')).toContainText('Ms. Rivera');
  await expect(page.getByRole('link', { name: 'Tools' })).toHaveClass(/active/);

  await page.goto('/#/runbooks');
  await page.getByRole('button', { name: 'Add starter checklists' }).click();
  await expect(page.locator('.rb-card')).toHaveCount(5);
  await page.locator('.rb-card', { hasText: 'Fire drill' }).getByRole('button', { name: 'Start drill' }).click();
  await expect(page.getByRole('timer')).toHaveText('0:00');
  await page.clock.runFor(65000);
  await expect(page.getByRole('timer')).toHaveText('1:05');
  await page.locator('.run-steps input').first().check();
  await page.getByLabel('Notes for next time').fill('Gate by the field was stuck');
  await page.getByRole('button', { name: 'Finish and log drill' }).click();
  const fire = page.locator('.rb-card', { hasText: 'Fire drill' });
  await expect(fire).toContainText('last run');
  await fire.getByText('Drill log (1)').click();
  await expect(fire).toContainText('1/8 steps · Gate by the field was stuck');
});

test('lunch nudge can be put off for 15 minutes', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-10T12:31:00-08:00') });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Lunch|Time to eat/ })).toBeVisible();
  await page.getByRole('button', { name: 'In 15 minutes' }).click();
  await expect(page.locator('.mindful')).toHaveCount(0);
  await page.clock.runFor(16 * 60 * 1000);
  await expect(page.locator('.mindful.nudge-lunch')).toBeVisible();
  await page.getByRole('button', { name: 'Eating now' }).click();
  await page.reload();
  await expect(page.locator('.hero-campus')).toBeVisible();
  await expect(page.locator('.mindful')).toHaveCount(0);
});

test('wins jar collects wins and brings one back on a busy day', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-20T15:40:00-08:00') });
  await page.goto('/#/wins');
  await page.getByLabel('A win from today').fill('The whole 2nd grade sang for the assembly');
  await page.getByRole('button', { name: 'Add a win' }).click();
  await expect(page.getByText('1 win in the jar')).toBeVisible();
  await page.goto('/#/reset');
  await page.getByLabel('One win from today').fill('A shy kid said hi');
  await page.getByRole('button', { name: 'Add to jar' }).click();
  await expect(page.getByText('Added to your wins jar.')).toBeVisible();
  await page.goto('/#/wins');
  await expect(page.getByText('2 wins in the jar')).toBeVisible();
  await page.getByRole('button', { name: 'Pull one out of the jar' }).click();
  await expect(page.locator('.win-slip')).toBeVisible();
  // Weeks later, with something overdue, a win comes back on the dashboard
  await page.clock.setFixedTime(new Date('2026-12-10T09:05:00-08:00'));
  await page.goto('/#/tasks/new');
  await page.reload();
  await page.getByLabel('Title').fill('Overdue report');
  await page.getByLabel('Due date').fill('2026-12-01');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: /^Overdue report/ })).toBeVisible(); // saved and back on the list
  await page.goto('/#/dashboard');
  await expect(page.locator('.win-remember')).toBeVisible();
});

test('a short disclaimer shows each time the app is opened', async ({ page, context }) => {
  await page.goto('/');
  const dlg = page.getByRole('dialog', { name: 'A quick note' });
  await expect(dlg).toContainText('not an official Hemet Unified School District app');
  await expect(dlg).toContainText('stays only on this device');
  await dlg.getByRole('button', { name: 'Got it' }).click();
  await expect(dlg).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.hero-campus')).toBeVisible();
  await expect(dlg).toHaveCount(0); // not again while the app stays open
  const again = await context.newPage();
  await again.goto('/');
  await expect(again.getByRole('dialog', { name: 'A quick note' })).toBeVisible(); // next launch
});

test('after 5 PM work tucks away and evening ideas appear', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-10T17:20:00-08:00') });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Your evening' })).toBeVisible();
  await expect(page.locator('.evening')).toContainText('Cheap and cozy');
  await expect(page.locator('.evening')).toContainText('Fun with friends');
  await expect(page.locator('.tuck')).toHaveClass(/tucked/);
  const first = await page.locator('.evening-text').first().innerText();
  await page.getByRole('button', { name: 'Another idea' }).first().click();
  await expect(page.locator('.evening-text').first()).not.toHaveText(first);
  await page.getByRole('button', { name: /Work stuff, done for today/ }).click();
  await expect(page.getByRole('heading', { name: 'Daily briefing' })).toBeVisible();
  await page.screenshot({ path: 'test-results/now/evening.png', fullPage: false });
  // Turn it off in Settings
  await page.goto('/#/settings');
  await page.getByLabel('Evening starts').selectOption('');
  await page.goto('/#/dashboard');
  await expect(page.locator('.evening')).toHaveCount(0);
  await expect(page.locator('.tuck')).not.toHaveClass(/tucked/);
});

test('tools: staff, coverage and duty rotations', async ({ page }) => {
  await open(page, '/#/coverage');
  await page.getByRole('button', { name: /Edit staff list/ }).click();
  for (const n of ['Ms. Rivera', 'Mr. Chen', 'Mrs. Patel']) {
    await page.getByLabel('Name').fill(n);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.locator('.staff-list')).toContainText(n);
  }
  await page.getByRole('button', { name: '+ Log an absence' }).click();
  await page.getByLabel('Who is out').selectOption({ label: 'Mr. Chen' });
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.task-list')).toContainText('Mr. Chen is out');
  await expect(page.locator('.task-list')).toContainText('Needs coverage');
  await page.goto('/#/dashboard');
  await expect(page.locator('.briefing')).toContainText('Coverage needed: Mr. Chen is out today');
  await page.goto('/#/coverage');
  await page.getByRole('button', { name: /Mr. Chen is out/ }).click();
  await page.getByLabel('Covered by All day').selectOption({ label: 'Mrs. Patel (0 recent)' });
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('.task-list')).toContainText('All day: Mrs. Patel');
  await expect(page.locator('.fair-list')).toContainText('Mrs. Patel');

  await page.goto('/#/duties');
  await page.getByRole('button', { name: '+ New duty' }).click();
  await page.getByRole('textbox', { name: 'Duty', exact: true }).fill('Morning drop-off');
  await page.getByRole('group', { name: 'Days' }).getByRole('button', { name: 'Wed' }).click(); // turn Wednesday off
  await page.locator('.steps-edit').getByRole('button', { name: 'Ms. Rivera' }).click();
  await page.locator('.steps-edit').getByRole('button', { name: 'Mr. Chen' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  const row = page.locator('.duty-table tbody tr').first();
  await expect(row).toContainText('Morning drop-off');
  await expect(row.locator('td')).toHaveText(['Ms. Rivera', 'Ms. Rivera', '', 'Ms. Rivera', 'Ms. Rivera']);
});

test('email templates fill in and copy, and can be edited', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '/#/templates');
  await expect(page.locator('.tpl-card')).toHaveCount(10);
  await page.getByRole('button', { name: 'Families' }).click();
  await expect(page.locator('.tpl-card')).toHaveCount(4);
  await page.locator('.tpl-card', { hasText: 'Positive note home' }).getByRole('button', { name: 'Use' }).click();
  await page.getByLabel('Parent name').fill('Ms. Lopez');
  await page.getByLabel('Student first name').fill('Mia');
  await page.getByLabel('What they did well').fill('helped a new classmate find the library');
  await expect(page.locator('.tpl-subject')).toHaveText('Some good news about Mia');
  await expect(page.locator('.tpl-body')).toContainText('Hello Ms. Lopez,');
  await expect(page.locator('.tpl-body')).toContainText('Today Mia helped a new classmate find the library.');
  await expect(page.getByRole('link', { name: 'Open in Mail' })).toHaveAttribute('href', /^mailto:\?subject=Some%20good%20news%20about%20Mia&body=/);
  await page.getByRole('button', { name: 'Copy' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Subject: Some good news about Mia');
  // Nothing typed into a draft is stored
  const stored = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('vice-principal-hub'); r.onsuccess = () => { const q = r.result.transaction('templates').objectStore('templates').getAll(); q.onsuccess = () => res(JSON.stringify(q.result)); }; }));
  expect(stored).not.toContain('Mia');
  // Add her own
  await page.getByRole('button', { name: '+ New template' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Book fair volunteers');
  await page.getByLabel('Message').fill('Hi [Name], thank you for helping at the book fair!');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.locator('.tpl-card')).toHaveCount(11);
  await page.reload();
  await expect(page.locator('.tpl-card')).toHaveCount(11); // starters are not added twice
});

test('tools: rooms and carts catch double-bookings', async ({ page }) => {
  await open(page, '/#/rooms');
  await page.getByRole('button', { name: 'Chromebook carts' }).click();
  await page.getByRole('button', { name: '+ Add cart' }).click();
  await page.getByLabel('Name').fill('Cart A');
  await page.getByRole('button', { name: 'Save' }).click();
  const cart = page.locator('.res-card', { hasText: 'Cart A' });
  await cart.getByRole('button', { name: 'Book', exact: true }).click();
  await cart.getByLabel('For', { exact: true }).fill('Ms. Rivera');
  await cart.getByRole('button', { name: 'Save booking' }).click();
  await expect(cart).toContainText('Ms. Rivera');
  await cart.getByRole('button', { name: 'Book', exact: true }).click();
  await cart.getByLabel('From').fill('09:00');
  await cart.getByLabel('To').fill('10:00');
  await cart.getByLabel('For', { exact: true }).fill('Mr. Chen');
  await expect(cart.getByText('Overlaps with Ms. Rivera')).toBeVisible();
  page.once('dialog', (d) => d.accept());
  await cart.getByRole('button', { name: 'Save booking' }).click();
  await expect(page.getByRole('alert')).toContainText('1 double-booking');
  await page.goto('/#/dashboard');
  await expect(page.locator('.briefing')).toContainText('Cart A is double-booked today');
});

test('tools: groups, seating and buddies', async ({ page }) => {
  await open(page, '/#/groups');
  await page.getByLabel(/Names, one per line/).fill('Ava\nBen\nCam\nDee\nEli\nFay\nGus');
  await page.getByLabel(/Keep apart/).fill('Ava & Ben');
  await page.getByRole('button', { name: 'Shuffle', exact: true }).click();
  await expect(page.locator('.group-box')).toHaveCount(2);
  await page.getByRole('button', { name: 'Seating chart' }).click();
  await page.getByLabel('Rows').fill('2');
  await page.getByLabel('Seats per row').fill('4');
  await page.getByRole('button', { name: 'Shuffle', exact: true }).click();
  await expect(page.locator('.seat')).toHaveCount(8);
  await expect(page.locator('.seat.empty')).toHaveCount(1);
  await page.getByRole('button', { name: 'Peer buddies' }).click();
  page.once('dialog', (d) => d.accept('Room 12'));
  await page.getByRole('button', { name: 'Save this list' }).click();
  await page.getByRole('button', { name: 'Shuffle', exact: true }).click();
  await expect(page.locator('.group-box')).toHaveCount(3);
  await page.getByRole('button', { name: /Remember these buddies/ }).click();
  await page.reload();
  await page.getByLabel('Saved list').selectOption({ label: 'Room 12 (7)' });
  await expect(page.getByLabel(/Names, one per line/)).toHaveValue(/Ava\nBen/);
});

test('tools: meeting prep turns action items into tasks', async ({ page }) => {
  await open(page, '/#/meetings');
  await page.getByRole('button', { name: '+ New meeting' }).click();
  await page.getByRole('textbox', { name: 'Meeting', exact: true }).fill('Grade 3 team');
  await page.getByLabel('New agenda item').fill('Reading benchmarks');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByLabel('New action item').fill('Share benchmark dates');
  await page.getByRole('button', { name: 'Add to Circle Back' }).click();
  await expect(page.locator('form[aria-label="Meeting"]')).toContainText('Share benchmark dates');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Share benchmark dates' }).click();
  await expect(page).toHaveURL(/#\/tasks\//);
  await page.getByRole('button', { name: 'Open meeting' }).click();
  await expect(page.getByLabel('Agenda item', { exact: true })).toHaveValue('Reading benchmarks');
});

test('staff check-in nudge mentions someone who has covered a lot', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-10T10:31:00-08:00') });
  await page.goto('/');
  await page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('vice-principal-hub');
    r.onsuccess = () => {
      const tx = r.result.transaction(['staff', 'absences'], 'readwrite');
      tx.objectStore('staff').put({ id: 's1', name: 'Mrs. Patel', campus: 'shared' });
      tx.objectStore('absences').put({ id: 'a1', date: '2026-12-08', campus: 'cottonwood', staffId: 'x', slots: [{ when: 'AM', coveredBy: 's1' }, { when: 'PM', coveredBy: 's1' }] });
      tx.oncomplete = res;
    };
  }));
  await page.reload();
  await expect(page.locator('.mindful.nudge-staff')).toBeVisible();
  await expect(page.locator('.mindful')).toContainText('Mrs. Patel has covered 2 times');
});

test('tools: weekly summary', async ({ page }) => {
  await open(page, '/#/tasks/new');
  await page.getByLabel('Title').fill('Late report');
  await page.getByLabel('Due date').fill('2026-12-01');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('/#/summary');
  await expect(page.getByText('Week of')).toContainText('(this week)');
  await expect(page.locator('.summary-now').first()).toContainText('1 overdue');
  await page.getByRole('button', { name: 'Previous week' }).click();
  await expect(page.getByRole('button', { name: 'This week' })).toBeVisible();
});

test('restorative check-in adapts to TK–K and middle school', async ({ page }) => {
  await open(page, '/#/check-in');
  await page.getByRole('radio', { name: 'TK–K' }).click();
  await expect(page.locator('.kid-big')).toContainText("Let's figure it out together");
  await page.getByRole('button', { name: "Let's start" }).click();
  await expect(page.getByRole('button', { name: /Bunny breaths/ })).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: /Didn't get a turn/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('.kid-choice')).toHaveCount(5); // just a few big faces
  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('radio', { name: 'Grades 6–8' }).click();
  await expect(page.locator('.kid-big')).toContainText('not a punishment');
  await page.getByRole('button', { name: "Let's start" }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: /Online \/ phone/ }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: /Disrespected/ }).click();
  await page.locator('.steps button').last().click();
  await expect(page.locator('dl.summary')).toContainText('Grades 6–8');
  await expect(page.locator('dl.summary')).toContainText('Online / phone');
  await page.getByRole('button', { name: 'Save summary' }).click();
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Grades 6–8' })).toHaveAttribute('aria-checked', 'true'); // remembered
});

test('student corner: games, jokes and good news printables', async ({ page }) => {
  await open(page, '/#/students');
  // Tic-tac-toe, two players: X wins the top row
  await page.getByRole('button', { name: 'Two players' }).click();
  for (const sq of [1, 4, 2, 5, 3]) await page.getByRole('button', { name: new RegExp(`^Square ${sq}$`) }).click();
  await expect(page.locator('.game-status')).toHaveText('X wins! 🎉');
  await page.getByRole('button', { name: 'Play again' }).click();
  // Against the computer, it answers
  await page.getByRole('button', { name: 'Play the computer' }).click();
  await page.getByRole('button', { name: /^Square 5$/ }).click();
  await page.clock.runFor(600);
  await expect(page.locator('.ttt-cell.o')).toHaveCount(1);
  // Hard mode: the computer blocks the kid's row
  await page.getByRole('radio', { name: 'Hard' }).click();
  await expect(page.getByText('Hard never loses')).toBeVisible();
  await page.getByRole('button', { name: /^Square 1$/ }).click();
  await page.clock.runFor(600);
  await expect(page.locator('.ttt-cell.o')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^Square 5, O$/ })).toBeVisible(); // only safe answer to a corner
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Hard' })).toHaveAttribute('aria-checked', 'true'); // remembered
  // Rock, paper, scissors (smart mode)
  await page.getByRole('tab', { name: /Rock, paper, scissors/ }).click();
  await page.getByRole('radio', { name: /Smart/ }).click();
  await page.getByRole('button', { name: 'Rock', exact: true }).click();
  await page.clock.runFor(2000);
  await expect(page.locator('.game-status')).toHaveText(/You win|Computer wins|tie/);
  await expect(page.locator('.rps-hunch')).toHaveText(/hunch you'd pick rock/); // smart opens expecting rock
  for (let i = 0; i < 4; i++) { await page.getByRole('button', { name: 'Rock', exact: true }).click(); await page.clock.runFor(2000); }
  await expect(page.locator('.game-score')).toHaveText(/Computer [345]/); // learned the habit (a little randomness on purpose)
  // Jokes adapt to the grade level
  await page.getByRole('tab', { name: /Jokes and riddles/ }).click();
  await page.getByRole('radio', { name: 'Grades 6–8' }).click();
  await page.getByRole('button', { name: 'Tell me!' }).click();
  await expect(page.locator('.sc-answer')).toBeVisible();
  // Brain break timer
  await page.getByRole('tab', { name: /Brain breaks/ }).click();
  await page.getByRole('button', { name: 'Start 60 seconds' }).click();
  await page.clock.runFor(5000);
  await expect(page.getByRole('timer')).toHaveText('55');
  // Good news certificate and slips
  await page.getByRole('tab', { name: /Good news certificate/ }).click();
  await page.getByLabel("Student's first name").fill('Mia');
  await expect(page.locator('.certificate')).toContainText('Dear teacher,');
  await expect(page.locator('.certificate')).toContainText('Mia');
  await page.getByRole('button', { name: /Good news slips/ }).click();
  await expect(page.locator('.slip')).toHaveCount(8);
});

test('planning: repeating task, next up, countdown, holidays and calendar files', async ({ page }) => {
  await open(page, '/#/tasks/new');
  await page.getByLabel('Title').fill('Lunch duty sign-up sheet');
  await page.getByLabel('Due date').fill('2026-12-10');
  await page.getByLabel('Repeats').selectOption('weekly');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('checkbox', { name: 'Mark Lunch duty sign-up sheet done' }).click();
  await expect(page.getByText('Done. Next one: Thu, Dec 17.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Lunch duty sign-up sheet/ })).toContainText('every week');
  // Event with a countdown, then the offer to add it to the phone
  await page.goto('/#/calendar/new');
  await page.getByLabel('Title').fill('Winter program');
  await page.getByLabel('Date').fill('2026-12-15');
  await page.getByLabel('Start').fill('09:00');
  await page.getByLabel('Count down to this on Today').check();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText("Want it in your phone's calendar too?")).toBeVisible();
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: "Add to my phone's calendar" }).click();
  expect((await dl).suggestedFilename()).toBe('Winter program.ics');
  // Holidays show on the calendar
  await expect(page.locator('.holiday-note').filter({ hasText: 'Christmas Day' })).toBeVisible();
  // Import: one new event, and importing again makes no copies
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:e2e-1', 'DTSTART:20261211T220000Z', 'DTEND:20261211T230000Z', 'SUMMARY:Site council', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const file = { name: 'school.ics', mimeType: 'text/calendar', buffer: Buffer.from(ics) };
  await page.getByLabel('Import a calendar file (.ics)').setInputFiles(file);
  await page.getByRole('button', { name: 'Add 1 event' }).click();
  await expect(page.getByRole('button', { name: /^Site council/ })).toBeVisible();
  await page.getByLabel('Import a calendar file (.ics)').setInputFiles(file);
  await expect(page.getByText('Nothing new to add.')).toBeVisible();
  await expect(page.getByText('1 already here.')).toBeVisible();
  // Today: next up and countdown
  await page.goto('/#/dashboard');
  await expect(page.locator('.next-up')).toContainText('Site council'); // tomorrow's event is the next thing coming
  await expect(page.locator('.countdowns')).toContainText('Winter program');
  await expect(page.locator('.countdowns')).toContainText('5 days');
  // Holidays can be switched off
  await page.goto('/#/settings');
  await page.getByLabel('Show holidays').uncheck();
  await page.goto('/#/calendar');
  await expect(page.locator('.holiday-note')).toHaveCount(0);
});

test('care: day times, wind-down after midnight, journal prompt and focus timer', async ({ page }) => {
  await open(page, '/#/settings');
  await page.getByLabel('Morning starts').selectOption('06:30');
  await page.getByLabel('Bedtime (optional)').selectOption('00:30');
  await expect(page.getByText('Your day times are saved.').first()).toBeVisible();
  // Just after midnight: still evening, the wind-down card shows, and closing counts for the day before
  await page.clock.setFixedTime(new Date('2026-12-11T00:05:00-08:00'));
  await page.goto('/#/dashboard');
  await page.reload();
  await expect(page.getByRole('heading', { name: /Good evening/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Time to wind down' })).toBeVisible();
  await expect(page.locator('.wind-down')).toContainText('Bedtime in 25 min');
  await page.locator('.wind-down').getByRole('button', { name: 'Close the day' }).click();
  await expect(page.getByText('Thursday, December 10. A few minutes')).toBeVisible();
  await expect(page.locator('.journal-prompt')).toContainText('?');
  const p1 = await page.locator('.journal-prompt').innerText();
  await page.getByRole('button', { name: 'Another one' }).click();
  await expect(page.locator('.journal-prompt')).not.toHaveText(p1);
  // Focus timer
  await page.clock.install({ time: new Date('2026-12-11T09:00:00-08:00') });
  await page.goto('/#/focus');
  await page.reload();
  await page.getByRole('radio', { name: '10 min' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.clock.runFor(61_000);
  await expect(page.getByRole('timer')).toHaveText('8:59');
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.goto('/#/tools');
  await page.goto('/#/focus');
  await expect(page.getByRole('timer')).toHaveText('8:59'); // kept while away
  await page.getByRole('button', { name: 'Resume' }).click();
  await page.clock.runFor(540_000);
  await expect(page.getByText("Time's up.")).toBeVisible();
});

test('looks: calm theme, season label, birthday card with confetti once, and the Sunday review', async ({ page }) => {
  await open(page, '/#/settings');
  await expect(page.locator('.season-tag')).toContainText('Winter');
  await page.getByRole('radio', { name: 'Sage' }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--accent'))).toBe('#4a6b52');
  await page.getByRole('radio', { name: 'Campus colours' }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--accent'))).toBe('');
  await page.getByLabel('Seasons for').selectOption('south');
  await expect(page.locator('.season-tag')).toContainText('Summer');
  await page.getByLabel('Birthday month').selectOption('12');
  await page.getByLabel('Birthday day').selectOption('10');
  await page.goto('/#/dashboard');
  await expect(page.getByRole('heading', { name: 'Happy birthday!' })).toBeVisible();
  await expect(page.locator('.confetti span').first()).toBeAttached();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Happy birthday!' })).toBeVisible();
  await expect(page.locator('.confetti')).toHaveCount(0); // once a year
  // Sunday: the weekly review card, and saving answers
  await page.clock.setFixedTime(new Date('2026-12-13T10:00:00-08:00'));
  await page.reload();
  await page.getByRole('button', { name: 'Open weekly review' }).click();
  await expect(page.getByRole('heading', { name: 'Weekly review', level: 1 })).toBeVisible();
  await page.getByLabel('What went well this week?').fill('The birthday!');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.goto('/#/dashboard');
  await expect(page.getByRole('button', { name: 'Open weekly review' })).toHaveCount(0);
});

test('no confetti when the device asks for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/#/settings');
  await page.getByLabel('Birthday month').selectOption('12');
  await page.getByLabel('Birthday day').selectOption('10');
  await page.goto('/#/dashboard');
  await expect(page.getByRole('heading', { name: 'Happy birthday!' })).toBeVisible();
  await expect(page.locator('.confetti')).toHaveCount(0);
});

test('welcome tour on a brand-new install, replay from Settings, not for people already using the app', async ({ page }) => {
  await open(page);
  const tour = page.getByRole('dialog');
  await expect(tour).toContainText('Step 1 of 3');
  await tour.getByLabel('When does your morning start?').selectOption('07:00');
  await tour.getByRole('button', { name: 'Next' }).click();
  await expect(tour).toContainText('Your day at a glance');
  await tour.getByRole('button', { name: 'Back' }).click();
  await expect(tour).toContainText('Step 1 of 3');
  await tour.getByRole('button', { name: 'Next' }).click();
  await tour.getByRole('button', { name: 'Next' }).click();
  await tour.getByRole('button', { name: "Let's go" }).click();
  await expect(tour).toHaveCount(0);
  await page.goto('/#/settings');
  await expect(page.getByLabel('Morning starts')).toHaveValue('07:00'); // the answer was kept
  await page.reload();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Replay the tour' }).click();
  await expect(page.getByRole('dialog')).toContainText('Step 1 of 3');
  await page.getByRole('button', { name: 'Skip' }).click();
  // Someone who set the app up before this update never sees it
  await page.evaluate(() => localStorage.removeItem('apa.tour'));
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('quick capture opens focused and keeps fast entries; manifest has shortcuts', async ({ page }) => {
  await open(page, '/#/capture');
  const box = page.getByLabel("What's on your mind?");
  await expect(box).toBeFocused();
  await box.fill('Ask about gym lights');
  await box.press('Enter');
  await box.fill('Order more lanyards');
  await box.press('Enter');
  await expect(page.getByText('Captured: Order more lanyards')).toBeVisible();
  await page.goto('/#/tasks');
  await expect(page.getByRole('button', { name: /^Ask about gym lights/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Order more lanyards/ })).toBeVisible();
  const manifest = await (await page.request.get('/manifest.webmanifest')).json();
  expect(manifest.shortcuts.map((s) => s.url)).toEqual(['./#/capture', './#/tasks', './#/calendar', './#/reset']);
});

test('optional weather: off by default, a typed town, umbrella heads-up', async ({ page }) => {
  await page.route('https://geocoding-api.open-meteo.com/**', (r) => r.fulfill({ json: { results: [{ name: 'Hemet', admin1: 'California', latitude: 33.7476, longitude: -116.972 }] } }));
  let asked = '';
  await page.route('https://api.open-meteo.com/**', (r) => { asked = r.request().url(); r.fulfill({ json: { current: { temperature_2m: 58, weather_code: 2 }, daily: { weather_code: [2, 63], temperature_2m_max: [64, 57], temperature_2m_min: [41, 45], precipitation_probability_max: [5, 70] } } }); });
  await open(page);
  await expect(page.locator('.weather')).toHaveCount(0);
  await page.goto('/#/settings');
  await page.getByLabel('Show weather on Today').check();
  await page.getByLabel('Town or city').fill('Hemet');
  await page.getByRole('button', { name: 'Use this town' }).click();
  await expect(page.getByText('Location: Hemet, California')).toBeVisible();
  await page.goto('/#/dashboard');
  await expect(page.locator('.weather')).toContainText('58°F');
  await expect(page.locator('.weather')).toContainText('Umbrella tomorrow');
  expect(asked).toContain('latitude=33.7');
  expect(asked).toContain('longitude=-117');
});
