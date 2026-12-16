import { expect, test } from '@playwright/test';
import { HistoryPage } from '../pages/HistoryPage';

for (const mode of ['light', 'dark'] as const) {
  for (const width of [375, 1280]) {
    test(`history page ${width}px ${mode}`, async ({ page }) => {
      const h = new HistoryPage(page);
      await h.open('history-fresh', mode, width);
      await expect(page.getByRole('heading', { level: 1 })).toContainText('21 of 39');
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
  await expect(page.getByText('In project KRH')).toBeVisible();
});
