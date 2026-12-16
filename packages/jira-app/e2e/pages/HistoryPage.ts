import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/** Page object for the Jira "Kafka review history" global page. */
export class HistoryPage {
  constructor(readonly page: Page) {}
  async open(fixture: string, mode: 'light' | 'dark', width: number) {
    await this.page.setViewportSize({ width, height: 900 });
    await this.page.emulateMedia({ colorScheme: mode });
    await this.page.goto(`/?fixture=${fixture}&mode=${mode}`);
    await this.page.evaluate(() => document.fonts.ready);
  }
  load_button() { return this.page.getByRole('button', { name: /Load the Kafka bugs|Load again/ }); }
  rows() { return this.page.getByRole('heading', { name: /measured bugs/ }).locator('..').locator('..').getByRole('listitem'); }
  show_all() { return this.page.getByRole('button', { name: /^All / }); }
  async axe() {
    const r = await new AxeBuilder({ page: this.page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id);
  }
  shoot(name: string) { return this.page.screenshot({ path: `e2e/shots/${name}.png`, fullPage: true }); }
}
