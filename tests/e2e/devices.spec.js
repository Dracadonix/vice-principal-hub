import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Every screen, read straight from routes.js so new screens are covered automatically.
const PATHS = [...readFileSync('src/app/routes.js', 'utf8').matchAll(/path: '([^']+)'/g)].map((m) => m[1]);
const NOW = new Date('2026-12-10T09:05:00-08:00');

const SETUPS = [
  { name: "her phone (US English, Pacific time)", locale: 'en-US', timezoneId: 'America/Los_Angeles', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { name: 'Spanish, Mexico City', locale: 'es-MX', timezoneId: 'America/Mexico_City', viewport: { width: 820, height: 1180 } },
  { name: 'UK English, London', locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width: 1280, height: 800 } },
];

for (const setup of SETUPS) {
  test.describe(`first open and every screen: ${setup.name}`, () => {
    const { name, ...use } = setup;
    test.use(use);
    test(`no errors on any screen (${name})`, async ({ page }) => {
      const problems = [];
      page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
      await page.clock.install({ time: NOW });
      await page.goto('/');
      // A truly first open: the disclaimer greets her.
      await expect(page.getByRole('button', { name: 'Got it' })).toBeVisible();
      await page.getByRole('button', { name: /Got it|OK|Continue/i }).first().click();
      // A brand-new install then gets the welcome tour
      await expect(page.getByRole('dialog', { name: /Welcome/ })).toContainText('Step 1 of 3');
      await page.getByRole('button', { name: 'Skip' }).click();
      await expect(page.locator('#boot-error')).toBeHidden();
      for (const p of PATHS) {
        await page.goto(`/#/${p}`);
        await expect(page.getByRole('heading', { level: 1 }), p).toBeVisible();
      }
      expect(problems).toEqual([]);
    });
  });
}

test.describe('accessibility basics on every screen', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('apa.disclaimerSeen', '1');
      localStorage.setItem('apa.tour', 'done');
      localStorage.setItem('apa.nudges', JSON.stringify({ lastAt: 4102444800000 }));
    });
  });
  test('names, alt text, one h1 and a page language', async ({ page }) => {
    await page.clock.install({ time: NOW });
    await page.goto('/');
    expect(await page.getAttribute('html', 'lang')).toBeTruthy();
    for (const p of PATHS) {
      await page.goto(`/#/${p}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const report = await page.evaluate(() => {
        const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
        const nameOf = (el) => {
          const by = el.getAttribute('aria-labelledby');
          return (el.getAttribute('aria-label') || (by && by.split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' ')) ||
            [...(el.labels || [])].map((l) => l.textContent).join(' ') || (el.tagName !== 'INPUT' && el.tagName !== 'SELECT' && el.tagName !== 'TEXTAREA' ? el.textContent : '') ||
            el.getAttribute('title') || el.getAttribute('placeholder') || (el.type === 'submit' || el.type === 'button' ? el.value : '') || '').trim();
        };
        const controls = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=radio], [role=tab]')].filter(visible);
        return {
          unnamed: controls.filter((c) => !nameOf(c)).map((c) => c.outerHTML.slice(0, 120)),
          noAlt: [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).map((i) => i.src),
          h1s: [...document.querySelectorAll('h1')].filter(visible).length,
        };
      });
      expect(report.unnamed, `unnamed controls on ${p}`).toEqual([]);
      expect(report.noAlt, `images without alt on ${p}`).toEqual([]);
      expect(report.h1s, `visible h1 count on ${p}`).toBe(1);
    }
  });
});

test('a friendly card shows instead of a blank page if the app cannot load', async ({ page }) => {
  await page.route(/\/assets\/index-.*\.js$/, (route) => route.abort());
  await page.goto('/');
  const card = page.locator('#boot-error');
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading', { name: "The app couldn't start" })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.locator('#boot-error-details')).toContainText('Code loaded: no');
  await expect(page.locator('#boot-error-details')).toContainText('Storage:');
});

test('the start-up card stays hidden once the app runs', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/');
  await page.clock.runFor(12000);
  await expect(page.locator('#boot-error')).toBeHidden();
});
