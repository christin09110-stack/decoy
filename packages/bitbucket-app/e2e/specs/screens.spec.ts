import { expect, test } from '@playwright/test';
import type { mode } from '../pages/ConsolePage';
import { HandCardPage, PanelPage, TeamPage } from '../pages/PanelPage';
import { RoomPage } from '../pages/RoomPage';

const WIDTHS = [375, 768, 1280, 1440];
const MODES: mode[] = ['light', 'dark'];

for (const m of MODES) {
  for (const w of WIDTHS) {
    test(`first visit, ${w}px ${m}`, async ({ page }) => {
      const room = new RoomPage(page);
      await room.open('room-empty', m, w);
      await expect(room.title()).toHaveText('Would your review catch the bug?');
      await expect(page.getByRole('heading', { name: 'Team settings' })).toHaveCount(0);
      await expect(room.sit_button()).toBeVisible();
      await expect(room.sit_button()).toHaveCount(1);
      await expect(room.how_it_works()).toBeVisible();
      expect(await room.serious_axe_violations()).toEqual([]);
      await room.shoot(`room-empty-${w}-${m}`);
    });

    test(`drill dealt, ${w}px ${m}`, async ({ page }) => {
      const room = new RoomPage(page);
      await room.open('room-ready', m, w);
      await expect(room.pull_requests()).toHaveCount(3);
      await expect(page.getByText('Approved', { exact: true })).toBeVisible();
      await expect(room.next_button()).toHaveCount(1);
      await expect(page.getByText('To review', { exact: true })).toHaveCount(1);
      await expect(room.result_button()).toHaveCount(0);
      await expect(page.getByText('1 of 3 reviewed')).toBeVisible();
      expect(await room.serious_axe_violations()).toEqual([]);
      await room.shoot(`room-ready-${w}-${m}`);
    });

    test(`result, caught, ${w}px ${m}`, async ({ page }) => {
      const room = new RoomPage(page);
      await room.open('room-caught', m, w);
      await expect(room.result_heading()).toHaveText('You caught it');
      await expect(page.getByText('Bug caught · 1 false alarm')).toBeVisible();
      await page.getByRole('button', { name: 'Show the fix' }).click();
      await expect(page.getByRole('button', { name: 'Hide the fix' })).toBeVisible();
      await expect(page.getByText('fixed later').first()).toBeVisible();
      expect(await room.serious_axe_violations()).toEqual([]);
      await room.shoot(`room-caught-${w}-${m}`);
    });

    test(`result, missed, ${w}px ${m}`, async ({ page }) => {
      const room = new RoomPage(page);
      await room.open('room-missed', m, w);
      await expect(room.result_heading()).toHaveText('You missed it');
      expect(await room.serious_axe_violations()).toEqual([]);
      await room.shoot(`room-missed-${w}-${m}`);
    });

    test(`team page, ${w}px ${m}`, async ({ page }) => {
      const team = new TeamPage(page);
      await team.open('team-three', m, w);
      await expect(page.getByRole('heading', { name: "Your team's review drills" })).toBeVisible();
      await expect(page.getByText('Settings', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Sit a review drill' })).toHaveCount(1);
      expect(await team.serious_axe_violations()).toEqual([]);
      await team.shoot(`team-${w}-${m}`);
    });
  }

  test(`setting up, ${m}`, async ({ page }) => {
    const room = new RoomPage(page);
    await room.open('room-loading', m, 1440);
    await expect(room.progress()).toBeVisible();
    await expect(page.getByText(/Opening pull request \d of 3/)).toBeVisible();
    await room.shoot(`room-loading-1440-${m}`);
  });

  test(`PR panel, result, ${m}`, async ({ page }) => {
    const panel = new PanelPage(page);
    await panel.open('panel-reveal', m, 760);
    await expect(panel.later_fixed_rows().first()).toBeVisible();
    expect(await panel.serious_axe_violations()).toEqual([]);
    await panel.shoot(`panel-reveal-760-${m}`);
  });

  test(`PR panel, waiting, ${m}`, async ({ page }) => {
    const panel = new PanelPage(page);
    await panel.open('panel-sealed', m, 760);
    await expect(panel.waiting_line()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Check again' })).toHaveCount(0);
    expect(await panel.serious_axe_violations()).toEqual([]);
    await panel.shoot(`panel-sealed-760-${m}`);
  });

  test(`PR panel, idle on a one-file pull request, ${m}`, async ({ page }) => {
    const panel = new PanelPage(page);
    await panel.open('panel-idle', m, 760);
    await expect(page.locator('#app')).not.toContainText(/split|nothing|Decoy/i);
    expect((await page.locator('#app').innerText()).trim()).toBe('');
    await panel.shoot(`panel-idle-760-${m}`);
  });

  test(`PR panel, starting file on a multi-file pull request, ${m}`, async ({ page }) => {
    const panel = new PanelPage(page);
    await panel.open('panel-hand', m, 760);
    await expect(page.getByText('Start with this file')).toBeVisible();
    await panel.shoot(`panel-hand-760-${m}`);
  });

  test(`PR card, ${m}`, async ({ page }) => {
    const card = new HandCardPage(page);
    await card.open('card-deal', m, 320);
    await expect(card.start_line()).toBeVisible();
    expect(await card.serious_axe_violations()).toEqual([]);
    await card.shoot(`card-deal-320-${m}`);
  });
}

test('first visit button is live', async ({ page }) => {
  const room = new RoomPage(page);
  await room.open('room-empty', 'light', 1280);
  await expect(room.sit_button()).toBeEnabled();
});

test('workspace page with no team results offers a drill', async ({ page }) => {
  const team = new TeamPage(page);
  await team.open('room-empty', 'light', 1440);
  await expect(page.getByText('No team results yet')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sit a review drill' })).toBeVisible();
  await team.shoot('team-empty-1440-light');
});
