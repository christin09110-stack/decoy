import { expect, test } from '@playwright/test';
import type { mode } from '../pages/ConsolePage';
import { RoomPage } from '../pages/RoomPage';

// "Send me a surprise drill": one blind drill into your own review queue.
const SAYS = 'It will show up in your pull requests like any other review. Review it normally; Decoy tells you afterwards.';

for (const [m, w] of [['light', 1280], ['dark', 375]] as [mode, number][]) {
  test(`send a surprise drill, ${w}px ${m}`, async ({ page }) => {
    const room = new RoomPage(page);
    await room.open('room-empty', m, w);
    await expect(room.surprise_section()).toBeVisible();
    await expect(room.surprise_button()).toHaveText('Send me a surprise drill');
    await expect(room.surprise_button()).toBeEnabled();
    expect(await room.serious_axe_violations()).toEqual([]);
    await room.surprise_button().click();
    await expect(page.getByText('Your surprise drill is on its way')).toBeVisible();
    await expect(page.getByText(SAYS)).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Setting up the surprise drill' })).toBeVisible();
    await expect(room.surprise_button()).toHaveCount(0);
    // Nothing on the page says which changes they are.
    await expect(page.getByRole('list', { name: 'Pull requests in this drill' })).toHaveCount(0);
    expect(await room.serious_axe_violations()).toEqual([]);
    await room.shoot(`room-surprise-sent-${w}-${m}`);
  });
}

test('surprise drill in the pull requests: one at a time, no titles on the page', async ({ page }) => {
  const room = new RoomPage(page);
  await room.open('room-surprise-ready', 'light', 1280);
  await expect(page.getByText('Your surprise drill is in your pull requests')).toBeVisible();
  await expect(page.getByText(SAYS)).toBeVisible();
  await expect(room.surprise_button()).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Pull requests in this drill' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Review next' })).toHaveCount(0);
  expect(await room.serious_axe_violations()).toEqual([]);
  await room.shoot('room-surprise-ready-1280-light');
});

test('surprise drill decided: the result, scored like any drill, and another one on offer', async ({ page }) => {
  const room = new RoomPage(page);
  await room.open('room-surprise-decided', 'light', 1280);
  await expect(page.locator('#surprise-result-h')).toHaveText('You missed it');
  await expect(room.surprise_section().getByRole('group', { name: 'How this change was reviewed' })).toBeVisible();
  await expect(room.surprise_button()).toHaveText('Send me another surprise drill');
  expect(await room.serious_axe_violations()).toEqual([]);
  await room.shoot('room-surprise-decided-1280-light');
});
