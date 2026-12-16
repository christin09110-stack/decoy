// The one door to the backend. Inside Bitbucket it is the Forge bridge; on the dev server with ?fixture=<name> it
// reads a fixture written by scripts/make_fixtures.ts from the real library and the real engine.
import type { open_reveal, reveal_result, sealed_reveal } from '../../../src/reveal';
import type { batch_view } from '../../../src/drill';
import type { card_view, team_view } from '../../../src/team';
import type { surprise_view } from '../../../src/surprise';
import type { source_view } from './source';

export type { open_reveal, reveal_result, sealed_reveal, batch_view, card_view, team_view, surprise_view };

/** One library the drill page offers ("Apache Kafka · 9 drills"). */
export type library_choice = { id: string; name: string; drills: number; decoys: number; source: source_view };

export type headline = { misses: number; of: number; decoys: number; near: number; about: number; text: string; source?: source_view };
export type author_view = { active: boolean; is_you: boolean; until: string | null };
export type room_data = {
  headline: headline;
  batch: batch_view | null;
  team: team_view;
  author?: author_view;
  dealing?: { on: boolean; changed_at: string };
  libraries?: library_choice[];
  surprise?: surprise_view | null;
};
export type panel_data =
  | { kind: 'drill'; tray: string; batch_id: string; reveal: reveal_result; ready: boolean; mode?: 'practice' | 'queue'; batch?: batch_view | null }
  | { kind: 'real'; card: card_view };

const params = new URLSearchParams(location.search);
export const fixture_name = import.meta.env.DEV ? params.get('fixture') : null;

const fixtures = import.meta.env.DEV ? import.meta.glob('../../fixtures/*.json') : {};

const from_fixture = async <t>(fn: string): Promise<t> => {
  const load = fixtures[`../../fixtures/${fixture_name}.json`];
  if (!load) throw new Error(`no fixture ${fixture_name}`);
  const data = ((await load()) as { default: Record<string, unknown> }).default;
  return data[fn] as t;
};

const call = async <t>(fn: string, payload?: Record<string, unknown>): Promise<t> => {
  if (fixture_name) return from_fixture<t>(fn);
  const { invoke } = await import('@forge/bridge');
  return (await invoke(fn, payload)) as t;
};

export const api = {
  room: () => call<room_data>('room'),
  sit: (drill?: number, library?: string) => call<room_data>('sit', { ...(drill ? { drill } : {}), ...(library ? { library } : {}) }),
  surprise: (library?: string) => call<room_data>('surprise', library ? { library } : {}),
  surprise_step: () => call<room_data>('surprise_step'),
  surprise_check: () => call<room_data>('surprise_check'),
  load: () => call<room_data>('load'),
  volunteer: () => call<room_data>('volunteer'),
  dealing: (on: boolean) => call<room_data>('dealing', { on }),
  reveal: (batch_id: string) => call<reveal_result>('reveal', { batch_id }),
  panel: () => call<panel_data>('panel'),
  card: () => call<card_view>('card'),
  team: () => call<team_view>('team'),
};

export const module_key = async (): Promise<string> => {
  if (fixture_name) return params.get('module') ?? 'decoy-room';
  const { view } = await import('@forge/bridge');
  const ctx = (await view.getContext()) as { moduleKey?: string };
  return ctx.moduleKey ?? 'decoy-room';
};

export const enable_theme = async (): Promise<void> => {
  if (fixture_name) {
    const mode = params.get('mode');
    if (mode) document.documentElement.setAttribute('data-color-mode', mode);
    return;
  }
  try {
    const { view } = await import('@forge/bridge');
    await view.theme.enable();
  } catch {
    // Not every host exposes theming; the CSS falls back to prefers-color-scheme.
  }
};

/** Open a Bitbucket page from inside the iframe. */
export const open_url = async (url: string, e?: MouseEvent): Promise<void> => {
  if (fixture_name) return;
  e?.preventDefault();
  const { router } = await import('@forge/bridge');
  try {
    await router.navigate(url);
  } catch {
    await router.open(url);
  }
};
