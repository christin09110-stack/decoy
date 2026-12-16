import { expect, test } from '@playwright/test';
import { HistoryPage } from '../pages/HistoryPage';

for (const mode of ['light', 'dark'] as const) {
  for (const width of [375, 768, 1280, 1440]) {
    test(`history page ${width}px ${mode}`, async ({ page }) => {
      const h = new HistoryPage(page);
      await h.open('history-fresh', mode, width);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kafka review history');
      await expect(page.getByText('21 of 39')).toBeVisible();
      await expect(h.load_button()).toBeVisible();
      await expect(h.rows()).toHaveCount(21);
      await h.show_all().click();
      await expect(h.rows()).toHaveCount(39);
      expect(await h.axe()).toEqual([]);
      await h.shoot(`history-${width}-${mode}`);
    });
  }
}

test('after loading, the page says where the bugs went', async ({ page }) => {
  const h = new HistoryPage(page);
  await h.open('history', 'light', 1280);
  await expect(page.getByText(/bugs are in project KRH, 21 with no comment/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the 21 in Jira →' })).toBeVisible();
});
