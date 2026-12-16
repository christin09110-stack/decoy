import type { Page } from '@playwright/test';
import { ConsolePage } from './ConsolePage';

export class PanelPage extends ConsolePage {
  constructor(page: Page) {
    super(page, 'decoy-panel');
  }
  later_fixed_rows() { return this.page.locator('tr.bg-lit-bg'); }
  check_again() { return this.page.getByRole('button', { name: 'Check again' }); }
}

export class HandCardPage extends ConsolePage {
  constructor(page: Page) {
    super(page, 'decoy-hand');
  }
  start_line() { return this.page.getByText('Start reading at'); }
}

export class TeamPage extends ConsolePage {
  constructor(page: Page) {
    super(page, 'decoy-drills');
  }
}
