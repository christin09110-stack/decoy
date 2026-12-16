import { expect, test } from '@playwright/test';
import type { mode } from '../pages/ConsolePage';
import { HandCardPage, PanelPage, TeamPage } from '../pages/PanelPage';
import { RoomPage } from '../pages/RoomPage';

const WIDTHS = [375, 768, 1280];
const MODES: mode[] = ['light', 'dark'];

for (const m of MODES) {
  for (const w of WIDTHS) {
    test(`drill room, first visit, ${w}px ${m}`, async ({ page }) => {
      const room = new RoomPage(page);
      await room.open('room-empty', m, w);
      await expect(room.headline()).toContainText('21 of 39');
      await expect(room.sit_button()).toBeVisible();
      await expect(room.rules()).toBeVisible();
      expect(await room.serious_axe_violations()).toEqual([]);
      await room.shoot(`room-empty-${w}-${m}`);
    });

    test(`drill room, trays dealt, ${w}px ${m}`, async ({ page }) => {
      const room = new RoomPage(page);
      await room.open('room-ready', m, w);
      await expect(room.trays()).toHaveCount(3);
      await expect(page.getByText('Not decided yet').first()).toBeVisible();
      expect(await room.serious_axe_violations()).toEqual([]);
      await room.shoot(`room-ready-${w}-${m}`);
    });

    test(`drill room, reveal (caught), ${w}px ${m}`, async ({ page }) => {
      const room = new RoomPage(page);
      await room.open('room-caught', m, w);
      await expect(room.reveal_heading()).toBeVisible();
      await expect(page.getByText('Caught.', { exact: false }).first()).toBeVisible();
      expect(await room.serious_axe_violations()).toEqual([]);
      await room.shoot(`room-caught-${w}-${m}`);
    });

    test(`drill room, reveal (missed), ${w}px ${m}`, async ({ page }) => {
      const room = new RoomPage(page);
      await room.open('room-missed', m, w);
      await expect(room.reveal_heading()).toBeVisible();
      expect(await room.serious_axe_violations()).toEqual([]);
      await room.shoot(`room-missed-${w}-${m}`);
    });

    test(`workspace drills page, ${w}px ${m}`, async ({ page }) => {
      const team = new TeamPage(page);
      await team.open('team-three', m, w);
      await expect(page.getByRole('heading', { name: 'Drills in this workspace' })).toBeVisible();
      expect(await team.serious_axe_violations()).toEqual([]);
      await team.shoot(`team-${w}-${m}`);
    });
  }

  test(`loading progress, ${m}`, async ({ page }) => {
    const room = new RoomPage(page);
    await room.open('room-loading', m, 1280);
    await expect(room.progress()).toBeVisible();
    await room.shoot(`room-loading-1280-${m}`);
  });

  test(`PR panel, reveal, ${m}`, async ({ page }) => {
    const panel = new PanelPage(page);
    await panel.open('panel-reveal', m, 760);
    await expect(panel.later_fixed_rows().first()).toBeVisible();
    expect(await panel.serious_axe_violations()).toEqual([]);
    await panel.shoot(`panel-reveal-760-${m}`);
  });

  test(`PR panel, sealed, ${m}`, async ({ page }) => {
    const panel = new PanelPage(page);
    await panel.open('panel-sealed', m, 760);
    await expect(panel.check_again()).toBeVisible();
    await panel.shoot(`panel-sealed-760-${m}`);
  });

  test(`PR card, your hand, ${m}`, async ({ page }) => {
    const card = new HandCardPage(page);
    await card.open('card-deal', m, 320);
    await expect(card.start_line()).toBeVisible();
    expect(await card.serious_axe_violations()).toEqual([]);
    await card.shoot(`card-deal-320-${m}`);
  });
}
