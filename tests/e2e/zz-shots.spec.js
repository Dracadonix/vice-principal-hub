import { test, expect } from '@playwright/test';
test.use({ viewport: { width: 1180, height: 820 } });
test('current look', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('apa.disclaimerSeen', '1'));
  await page.clock.install({ time: new Date('2026-12-10T09:20:00-08:00') });
  await page.goto('/');
  await page.evaluate(() => new Promise((r) => {
    const req = indexedDB.open('vice-principal-hub');
    req.onsuccess = () => {
      const tx = req.result.transaction(['tasks', 'commitments', 'meta'], 'readwrite');
      const now = new Date().toISOString();
      tx.objectStore('meta').put({ key: 'profile', value: { name: 'Mom' } });
      tx.objectStore('tasks').put({ id: 's1', title: 'Send attendance letters', campus: 'cottonwood', status: 'open', priority: 'normal', dueDate: '2026-12-08', category: 'Paperwork', createdAt: now, updatedAt: now });
      tx.objectStore('tasks').put({ id: 's2', title: 'Projector in Room 4', campus: 'shared', status: 'waiting', waitingOn: 'IT', followUpDate: '2026-12-10', category: 'Facilities', createdAt: now, updatedAt: now });
      tx.objectStore('commitments').put({ id: 'k1', title: 'Grade-level meeting', campus: 'cottonwood', date: '2026-12-10', start: '14:45', end: '15:30', kind: 'meeting', createdAt: now, updatedAt: now });
      tx.objectStore('commitments').put({ id: 'k2', title: 'Winter program', campus: 'cottonwood', date: '2026-12-15', start: '09:00', end: '10:00', kind: 'event', createdAt: now, updatedAt: now });
      tx.oncomplete = r;
    };
  }));
  await page.reload();
  await expect(page.getByText('Grade-level meeting')).toBeVisible();
  await page.screenshot({ path: 'test-results/now/dashboard.png', fullPage: true });
  await page.locator('.track').first().click();
  await page.locator('.bell').screenshot({ path: 'test-results/now/bell.png' });
  await page.goto('/#/perspective');
  await page.getByRole('combobox').selectOption('philosophy');
  await page.screenshot({ path: 'test-results/now/perspective.png' });
});
