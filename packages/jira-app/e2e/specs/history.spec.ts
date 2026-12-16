import { expect, test } from '@playwright/test';
import { HistoryPage } from '../pages/HistoryPage';

for (const mode of ['light', 'dark'] as const) {
  for (const width of [375, 768, 1280, 1440]) {
    test(`history page ${width}px ${mode}`, async ({ page }) => {
      const h = new HistoryPage(page);
      await h.open('history-fresh', mode, width);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Which reviews let bugs through?');
      await expect(h.load_button()).toBeVisible();
      await expect(h.rows()).toHaveCount(10);
      await page.getByRole('button', { name: 'Show all 21' }).click();
      await expect(h.rows()).toHaveCount(21);
      await h.show_all().click();
      await expect(h.rows()).toHaveCount(39);
      await h.load_button().click();
      await expect(page.getByRole('button', { name: 'Create project' })).toBeVisible();
      await page.getByRole('button', { name: 'Cancel' }).click();
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scroll).toBeLessThanOrEqual(width);
      expect(await h.axe()).toEqual([]);
      await h.shoot(`history-${width}-${mode}`);
    });
  }
}

test('after loading, the page says where the bugs went', async ({ page }) => {
  const h = new HistoryPage(page);
  await h.open('history', 'light', 1280);
  await expect(page.getByText(/bugs are in project KRH, 21 with no comment/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the 21 in Jira' })).toBeVisible();
});

test('the summary gets the wide column at desktop widths', async ({ page }) => {
  const h = new HistoryPage(page);
  await h.open('history-fresh', 'light', 1280);
  const row = h.rows().first();
  const key = await row.getByRole('link').boundingBox();
  const summary = await row.locator('span').first().boundingBox();
  expect(summary!.x).toBeGreaterThan(key!.x + key!.width);
  expect(summary!.width).toBeGreaterThan(400);
});
