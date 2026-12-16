import type { Page } from '@playwright/test';
import { ConsolePage } from './ConsolePage';

export class PanelPage extends ConsolePage {
  constructor(page: Page) {
    super(page, 'decoy-panel');
  }
  later_fixed_rows() { return this.page.getByText('fixed later'); }
  waiting_line() { return this.page.getByText('Part of your review drill: 1 of 3 done'); }
}

export class HandCardPage extends ConsolePage {
  constructor(page: Page) {
    super(page, 'decoy-hand');
  }
  start_line() { return this.page.getByText('Start with this file'); }
}

export class TeamPage extends ConsolePage {
  constructor(page: Page) {
    super(page, 'decoy-drills');
  }
}
