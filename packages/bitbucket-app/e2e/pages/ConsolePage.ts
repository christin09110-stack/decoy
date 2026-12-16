import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

export type mode = 'light' | 'dark';

/** Base page object: opens one Decoy module against a fixture, in a given appearance and width. */
export class ConsolePage {
  constructor(readonly page: Page, readonly module_key: string) {}

  async open(fixture: string, mode: mode, width: number) {
    await this.page.setViewportSize({ width, height: 900 });
    await this.page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
    await this.page.goto(`/?fixture=${fixture}&module=${this.module_key}&mode=${mode}`);
    await this.page.evaluate(() => document.fonts.ready);
  }

  async shoot(name: string) {
    await this.page.screenshot({ path: `e2e/shots2/${name}.png`, fullPage: true });
  }

  async serious_axe_violations() {
    const r = await new AxeBuilder({ page: this.page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  }
}
