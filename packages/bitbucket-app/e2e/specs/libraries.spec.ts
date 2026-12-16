import { expect, test } from '@playwright/test';
import type { mode } from '../pages/ConsolePage';
import { PanelPage } from '../pages/PanelPage';
import { RoomPage } from '../pages/RoomPage';

// The default build carries two libraries; the drill page lets you choose, Kafka first and selected.
for (const [m, w] of [['light', 1280], ['dark', 375]] as [mode, number][]) {
  test(`library choice on the first visit, ${w}px ${m}`, async ({ page }) => {
    const room = new RoomPage(page);
    await room.open('room-empty', m, w);
    await expect(room.library_choice()).toBeVisible();
    const kafka = room.library('Apache Kafka · 9 drills');
    const lang = room.library('Apache Commons Lang · 27 drills');
    await expect(kafka).toBeChecked();
    await expect(lang).not.toBeChecked();
    // Kafka's page reads exactly as before.
    await expect(page.getByText('Review three short pull requests from Apache Kafka. One of them later needed a bug fix.')).toBeVisible();
    await expect(page.getByText("Kafka's own reviewers approved all")).toBeVisible();
    expect(await room.serious_axe_violations()).toEqual([]);
    await room.shoot(`room-library-kafka-${w}-${m}`);

    await lang.check();
    await expect(lang).toBeChecked();
    await expect(page.getByText('Review three short pull requests from Apache Commons Lang. One of them later needed a bug fix.')).toBeVisible();
    await expect(page.getByText('of these bugs were merged into Apache Commons Lang and fixed later.')).toBeVisible();
    await expect(page.getByText('commons-lang-sandbox', { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Kafka's own reviewers approved all")).toHaveCount(0);
    await room.how_it_works().click();
    await expect(page.getByRole('button', { name: /^Sit drill \d+$/ })).toHaveCount(27);
    await expect(page.getByRole('button', { name: 'Sit drill 27' })).toBeVisible();
    await expect(room.sit_button()).toHaveCount(1);
    expect(await room.serious_axe_violations()).toEqual([]);
    await room.shoot(`room-library-lang-${w}-${m}`);
  });
}

test('Kafka keeps its nine numbered drills', async ({ page }) => {
  const room = new RoomPage(page);
  await room.open('room-empty', 'light', 1280);
  await room.how_it_works().click();
  await expect(page.getByRole('button', { name: /^Sit drill \d+$/ })).toHaveCount(9);
});

for (const m of ['light', 'dark'] as mode[]) {
  test(`Commons Lang result: no Kafka rows, links to Apache Jira and apache/commons-lang, ${m}`, async ({ page }) => {
    const room = new RoomPage(page);
    await room.open('lang-room-caught', m, 1280);
    await expect(room.result_heading()).toHaveText('You caught it');
    const result = page.locator('section[aria-labelledby="result-h"]');
    const review = page.getByRole('group', { name: 'How this change was reviewed' });
    await expect(review).toBeVisible();
    await expect(review.getByText('You', { exact: true })).toBeVisible();
    await expect(review.getByText("Kafka's reviewers")).toHaveCount(0);
    await expect(review.getByText('Claude Code')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^LANG-\d+$/ })).toHaveAttribute('href', /^https:\/\/issues\.apache\.org\/jira\/browse\/LANG-\d+$/);
    await expect(page.getByRole('link', { name: /^Original (commit|pull request)$/ })).toHaveAttribute('href', /^https:\/\/github\.com\/apache\/commons-lang\/(commit|pull)\//);
    await page.getByRole('button', { name: 'Show the fix' }).click();
    await expect(page.getByRole('link', { name: 'Open the fix' })).toHaveAttribute('href', /^https:\/\/github\.com\/apache\/commons-lang\//);
    expect(await result.textContent()).not.toMatch(/kafka/i);
    await expect(room.library('Apache Commons Lang · 27 drills')).toBeChecked();
    expect(await room.serious_axe_violations()).toEqual([]);
    await room.shoot(`room-lang-caught-1280-${m}`);
  });
}

test('Commons Lang result in the pull request panel', async ({ page }) => {
  const panel = new PanelPage(page);
  await panel.open('lang-panel-reveal', 'light', 760);
  await expect(panel.later_fixed_rows().first()).toBeVisible();
  await expect(page.getByText("Kafka's reviewers")).toHaveCount(0);
  expect(await page.evaluate(() => document.body.textContent ?? '')).not.toMatch(/kafka/i);
  expect(await panel.serious_axe_violations()).toEqual([]);
  await panel.shoot('panel-lang-reveal-760-light');
});
