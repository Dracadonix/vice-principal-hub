import { test, expect } from '@playwright/test';

// Thursday 2026-12-10, 9:05 AM Pacific.
const NOW = new Date('2026-12-10T09:05:00-08:00');
const PIN = 'owner-pin-1';
// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('apa.disclaimerSeen', '1'));
  await page.addInitScript(() => { if (!localStorage.getItem('apa.tour')) localStorage.setItem('apa.tour', 'done'); });
  await page.addInitScript(() => localStorage.setItem('apa.nudges', JSON.stringify({ lastAt: 4102444800000 })));
  await page.clock.install({ time: NOW });
});

async function open(page, path = '/') {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
}

/** Nothing about the collection is on screen, in the page, or loaded. */
async function expectHidden(page, chunks) {
  await expect(page.locator('nav')).not.toContainText('Kind Words');
  await expect(page.locator('.kw-featured')).toHaveCount(0);
  expect(await page.content()).not.toMatch(/Kind Words|kind-words/);
  if (chunks) expect(chunks.filter((u) => /KindWords|recipient|Admin|Featured/.test(u))).toEqual([]);
}

async function ownerIn(page) {
  await page.goto('/#/keepsake');
  const first = page.getByRole('button', { name: 'Set PIN' });
  await expect(page.getByRole('button', { name: /Set PIN|Unlock/ })).toBeVisible();
  await page.getByLabel('PIN', { exact: true }).fill(PIN);
  if (await first.isVisible()) { await page.getByLabel('Type it again').fill(PIN); await first.click(); }
  else await page.getByRole('button', { name: 'Unlock' }).click();
  await expect(page.getByRole('heading', { name: /private admin/ })).toBeVisible();
}

async function addMessage(page, { text, name, display = 'Full name', consent = true, approve = true, featured = false, note = '' }) {
  await page.getByRole('tab', { name: /Add a message|Edit message/ }).click();
  await page.getByLabel('The message').fill(text);
  if (name) await page.getByLabel("Sender's name").fill(name);
  await page.getByLabel('Show the name as').selectOption({ label: display });
  if (note) await page.getByLabel(/Private note/).fill(note);
  if (consent) await page.getByLabel(/okay to show this to her/).check();
  if (featured) await page.getByLabel(/Feature it on her dashboard/).check();
  if (approve) await page.getByRole('button', { name: 'Save and approve' }).click();
  else await page.getByRole('button', { name: 'Save as draft' }).click();
  await expect(page.getByRole('tab', { name: /Messages \(/ })).toHaveAttribute('aria-selected', 'true');
}

test('hidden by default: no menu, no dashboard card, no route, nothing loaded', async ({ page }) => {
  const chunks = [];
  page.on('request', (r) => chunks.push(r.url()));
  await open(page);
  await expectHidden(page, chunks);
  for (const v of ['Idyllwild', 'Both Campuses', 'Cottonwood']) {
    await page.getByRole('radio', { name: v }).click();
    await expectHidden(page, chunks);
  }
  // Phone layout: nothing under More either.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'More' }).click();
  await expect(page.locator('#more-sheet')).toBeVisible();
  await expectHidden(page, chunks);
  await page.setViewportSize({ width: 1024, height: 768 });
  // Typing the recipient address goes to the dashboard instead.
  await page.goto('/#/kind-words');
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
  await expectHidden(page, chunks);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
  await expectHidden(page, chunks);
});

test('owner adds messages privately; reveal shows approved ones only; hide keeps them', async ({ page }) => {
  await ownerIn(page);
  await expect(page.getByText('Hidden: she cannot see Kind Words')).toBeVisible();
  await addMessage(page, { text: 'You remember every kid by name.', name: 'Pat Example', featured: true, note: 'SECRET-NOTE' });
  await addMessage(page, { text: 'A first-name message.', name: 'Sam Sample', display: 'First name only' });
  await addMessage(page, { text: 'Draft not ready yet.', name: 'Drafty Person', approve: false });
  await addMessage(page, { text: 'No permission yet.', name: 'Waiting Person', consent: false, approve: false });

  await page.screenshot({ path: 'test-results/screens/keepsake-admin.png', fullPage: true });

  // Approve is refused without permission.
  const waiting = page.locator('.ks-item', { hasText: 'No permission yet.' });
  await waiting.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByLabel('The message')).toHaveValue('No permission yet.');
  await page.getByRole('button', { name: 'Cancel' }).click();

  // Photo of a handwritten card.
  await page.locator('.ks-item', { hasText: 'You remember every kid' }).getByRole('button', { name: 'Edit' }).click();
  await page.locator('input[type=file][accept="image/*"]').setInputFiles({ name: 'card.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('.ks-photos img')).toHaveCount(1);
  await page.getByRole('button', { name: 'Cancel' }).click();

  // Private preview: approved only, attribution respected.
  await page.getByRole('tab', { name: 'Private preview' }).click();
  await expect(page.locator('.kw-card')).toHaveCount(2);
  await expect(page.locator('.ks-preview')).toContainText('Pat Example');
  await expect(page.locator('.ks-preview')).toContainText('Sam');
  await expect(page.locator('.ks-preview')).not.toContainText('Sam Sample');
  await expect(page.locator('.ks-preview')).not.toContainText('Draft not ready');
  await expect(page.locator('.ks-preview')).not.toContainText('SECRET-NOTE');

  // Leaving the page locks it, and she still sees nothing (also after restart).
  await page.goto('/#/dashboard');
  await expectHidden(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
  await expectHidden(page);
  await page.goto('/#/keepsake');
  await expect(page.getByRole('button', { name: 'Unlock' })).toBeVisible();

  // Wrong PIN stays locked.
  await page.getByLabel('PIN', { exact: true }).fill('wrong-pin');
  await page.getByRole('button', { name: 'Unlock' }).click();
  await expect(page.getByRole('alert')).toContainText('does not match');

  // Reveal.
  await ownerIn(page);
  const revealBtn = page.getByRole('button', { name: 'Publish / Reveal Kind Words' });
  await expect(revealBtn).toBeDisabled();
  await page.getByLabel('Type REVEAL').fill('REVEAL');
  await revealBtn.click();
  await expect(page.getByText('Revealed: she can see Kind Words')).toBeVisible();

  await page.goto('/#/dashboard');
  await expect(page.locator('.kw-featured')).toContainText('You remember every kid by name.');
  await page.screenshot({ path: 'test-results/screens/keepsake-dashboard.png' });
  await expect(page.locator('nav')).toContainText('Kind Words');
  await page.goto('/#/kind-words');
  await expect(page.getByRole('heading', { name: 'Kind Words' })).toBeVisible();
  await expect(page.locator('.kw-card')).toHaveCount(2);
  await expect(page.locator('main')).not.toContainText('Draft not ready');
  await expect(page.locator('main')).not.toContainText('No permission yet');
  await expect(page.locator('main')).not.toContainText('SECRET-NOTE');
  await expect(page.locator('.kw-thumb img')).toHaveCount(1);
  await page.locator('.kw-card', { hasText: 'A first-name message' }).getByRole('button', { name: 'Save to favorites' }).click();
  await expect(page.getByRole('tab', { name: /Favorites/ })).toHaveText('Favorites (1)');
  await page.getByRole('tab', { name: /Favorites/ }).click();
  await expect(page.locator('.kw-card')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/screens/kind-words.png' });

  // Revealed state survives a restart and campus changes.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Kind Words' })).toBeVisible();
  await page.getByRole('radio', { name: 'Idyllwild' }).click();
  await expect(page.locator('.kw-card')).toHaveCount(2);

  // Hide again: gone from her app, content kept.
  await ownerIn(page);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Hide again' }).click();
  await expect(page.getByText('Hidden: she cannot see Kind Words')).toBeVisible();
  await expect(page.locator('.ks-item')).toHaveCount(4);
  await page.goto('/#/kind-words');
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
  await expectHidden(page);
});

test('normal backup has none of it', async ({ page }) => {
  await ownerIn(page);
  await addMessage(page, { text: 'BACKUP-PROBE message', name: 'Pat Example' });
  await page.goto('/#/settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download a backup|Back up now|Download backup/ }).first().click()]);
  const text = await (await dl.createReadStream()).toArray().then((c) => Buffer.concat(c).toString());
  expect(text).toContain('"app": "vice-principal-hub"');
  expect(text).not.toContain('BACKUP-PROBE');
  expect(text).not.toContain('keepsake');
});

test('Google Form responses come in as drafts', async ({ page }) => {
  await ownerIn(page);
  await page.getByRole('tab', { name: 'Import and move' }).click();
  const csv = 'Timestamp,Your name (optional),How should your name appear?,Your role,Campus,Your message to her,Is it okay to show this to her?,Anything I should know?\n'
    + '12/3/2026 14:05:11,Pat Example,My name,Teacher,Cottonwood,"Thank you, truly.",Yes,\n'
    + '12/4/2026 9:00:00,,Anonymous,Staff,Both,You see everyone,,\n';
  await page.locator('input[type=file][accept=".csv,text/csv"]').setInputFiles({ name: 'responses.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.locator('.ks-check')).toContainText('2 responses found · 1 with permission');
  await page.getByRole('button', { name: 'Add them as drafts' }).click();
  await expect(page.locator('.ks-item')).toHaveCount(2);
  await expect(page.locator('.ks-item .ks-badge.ok')).toHaveCount(0);

  // Private file export works.
  await page.getByRole('tab', { name: 'Import and move' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save private file' }).click()]);
  expect(dl.suggestedFilename()).toMatch(/^private-keepsake-\d{4}-\d{2}-\d{2}\.json$/);
});
