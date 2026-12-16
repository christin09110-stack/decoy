import { expect, test } from '@playwright/test';
import { PanelPage } from '../pages/PanelPage';
import { RoomPage } from '../pages/RoomPage';

// Screens rendered from a team library (fixtures custom-*.json: core built with DECOY_LIBRARY on Apache Commons Lang,
// then FIXTURE_PREFIX=custom- pnpm --filter @decoy/bitbucket-app fixtures). Nothing on them may say Kafka, including
// the collapsed "How it works" text.
const all_text = (page: import('@playwright/test').Page) => page.evaluate(() => document.body.textContent ?? '');

test('first visit names the team repository', async ({ page }) => {
  const room = new RoomPage(page);
  await room.open('custom-room-empty', 'light', 1280);
  await expect(room.title()).toHaveText('Would your review catch the bug?');
  await expect(page.getByText('Review three short pull requests from Apache Commons Lang. One of them later needed a bug fix.')).toBeVisible();
  await expect(page.getByText('apache-commons-lang-drills', { exact: true }).first()).toBeVisible();
  await room.how_it_works().click();
  await expect(page.getByText('Each drill is three real changes from the Apache Commons Lang history.', { exact: false })).toBeVisible();
  expect(await all_text(page)).not.toMatch(/kafka/i);
  expect(await room.serious_axe_violations()).toEqual([]);
});

for (const fixture of ['custom-room-ready', 'custom-room-loading', 'custom-room-caught', 'custom-room-missed']) {
  test(`${fixture} has no Kafka wording`, async ({ page }) => {
    const room = new RoomPage(page);
    await room.open(fixture, 'light', 1280);
    await expect(room.title().or(room.result_heading()).or(room.progress()).first()).toBeVisible();
    expect(await all_text(page)).not.toMatch(/kafka/i);
  });
}

test('result: no Kafka reviewers row, links go to the team repository', async ({ page }) => {
  const room = new RoomPage(page);
  await room.open('custom-room-caught', 'light', 1280);
  await expect(room.result_heading()).toBeVisible();
  await expect(page.getByRole('group', { name: 'How this change was reviewed' })).toBeVisible();
  await expect(page.getByText("Kafka's reviewers")).toHaveCount(0);
  const key = page.getByRole('link', { name: /^LANG-\d+$/ });
  await expect(key).toHaveAttribute('href', /^https:\/\/issues\.apache\.org\/jira\/browse\/LANG-\d+$/);
  await page.getByRole('button', { name: 'Show the fix' }).click();
  await expect(page.getByRole('link', { name: 'Open the fix' })).toHaveAttribute('href', /^https:\/\/github\.com\/apache\/commons-lang\//);
  expect(await all_text(page)).not.toMatch(/kafka/i);
  expect(await room.serious_axe_violations()).toEqual([]);
});

test('PR panel result has no Kafka wording', async ({ page }) => {
  const panel = new PanelPage(page);
  await panel.open('custom-panel-reveal', 'light', 760);
  await expect(panel.later_fixed_rows().first()).toBeVisible();
  expect(await all_text(page)).not.toMatch(/kafka/i);
});
