import type { Page } from '@playwright/test';
import { ConsolePage } from './ConsolePage';

export class RoomPage extends ConsolePage {
  constructor(page: Page) {
    super(page, 'decoy-room');
  }
  title() { return this.page.getByRole('heading', { level: 1 }); }
  sit_button() { return this.page.getByRole('button', { name: /Sit a review drill|Sit another drill/ }); }
  result_button() { return this.page.getByRole('button', { name: 'Show my result' }); }
  pull_requests() { return this.page.getByRole('list', { name: 'Pull requests in this drill' }).getByRole('listitem'); }
  progress() { return this.page.getByRole('progressbar'); }
  result_heading() { return this.page.locator('#result-h'); }
  how_it_works() { return this.page.getByText('How it works'); }
  settings() { return this.page.getByRole('heading', { name: 'Team settings' }); }
  next_button() { return this.page.getByRole('link', { name: 'Review next' }); }
  library_choice() { return this.page.getByRole('group', { name: 'Drills from' }); }
  library(name: RegExp | string) { return this.page.getByRole('radio', { name }); }
  surprise_button() { return this.page.getByRole('button', { name: /Send me (a|another) surprise drill/ }); }
  surprise_section() { return this.page.getByRole('region', { name: 'Surprise drill' }); }
}
