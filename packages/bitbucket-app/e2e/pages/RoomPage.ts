import type { Page } from '@playwright/test';
import { ConsolePage } from './ConsolePage';

export class RoomPage extends ConsolePage {
  constructor(page: Page) {
    super(page, 'decoy-room');
  }
  headline() { return this.page.getByRole('heading', { level: 1 }); }
  sit_button() { return this.page.getByRole('button', { name: /Sit a drill|Sit another/ }); }
  trays() { return this.page.getByRole('list', { name: 'Trays' }).getByRole('listitem'); }
  progress() { return this.page.getByRole('progressbar'); }
  reveal_heading() { return this.page.getByRole('heading', { name: /was the decoy/ }); }
  rules() { return this.page.getByRole('heading', { name: 'The rules Decoy keeps' }); }
}
