// Drills in the live queue. When a workspace turns dealing on, a daily job deals one batch to each member who has
// not had one in the last fortnight: three pull requests with them as reviewer, among their normal reviews.

import { may_deal_unasked } from '@decoy/core';
import type { bb } from './bb_rest';
import { active_author, load_batch, start_sitting } from './drill';
import type { drill_deps } from './drill';
import { keys, safe, update } from './store';
import type { kv } from './store';

export type dealing_settings = { readonly on: boolean; readonly changed_at: string };

const LIST = 'dealing-workspaces';

export const dealing_of = async (store: kv, ws: string): Promise<dealing_settings> =>
  (await store.get<dealing_settings>(`dealing:${safe(ws)}`)) ?? { on: false, changed_at: '' };

export const set_dealing = async (d: Pick<drill_deps, 'store' | 'now'>, ws: string, on: boolean): Promise<dealing_settings> => {
  const s = { on, changed_at: d.now() };
  await d.store.set(`dealing:${safe(ws)}`, s);
  await update<string[]>(d.store, LIST, (old) => {
    const rest = (old ?? []).filter((w) => w !== ws);
    return on ? [...rest, ws] : rest;
  });
  return s;
};

export type member_lister = (ws: string) => Promise<string[]>;

export const members_via = (api: bb): member_lister => async (ws) => api.member_ids(ws);

/** One pass of the daily job. Returns how many batches it dealt. `budget` caps the work per run. */
export const deal_round = async (d: drill_deps, members: member_lister, budget = 3): Promise<number> => {
  const workspaces = (await d.store.get<string[]>(LIST)) ?? [];
  let dealt = 0;
  for (const ws of workspaces) {
    if (!(await dealing_of(d.store, ws)).on) continue;
    const author = await active_author(d, ws);
    for (const account of await members(ws)) {
      if (dealt >= budget) return dealt;
      if (account === author?.account_id) continue;
      const key = keys.last_dealt(ws, await d.hash_id(account));
      if (!may_deal_unasked(await d.store.get<string>(key), d.now())) continue;
      const b = await start_sitting(d, ws, account, 'queue');
      await load_batch(d, b.batch_id, account);
      await d.store.set(key, d.now());
      dealt++;
    }
  }
  return dealt;
};
