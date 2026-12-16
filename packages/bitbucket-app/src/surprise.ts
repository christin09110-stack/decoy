// "Send me a surprise drill": one blind drill, dealt now to the person who asks, by the same code as the daily job
// (deal_blind). It looks like any other review: the change's own title and description, ordinary branch names, them
// as reviewer, no Decoy panel until all three are decided; then the panel and the drill page show the result, scored
// like any drill. One at a time per person. The drill page loads it a step per call (load_step), as it does a
// practice drill, so no call runs past the resolver time limit.

import type { source_view } from '@decoy/core';
import { deal_blind } from './dealing';
import { library_of_batch, load_step } from './drill';
import type { drill_deps } from './drill';
import { reveal } from './reveal';
import { keys, LOAD_STEPS } from './store';
import type { batch_record, kv } from './store';

export type surprise_record = { readonly batch_id: string; readonly sent_at: string };

export type surprise_view = {
  readonly status: 'loading' | 'ready' | 'failed' | 'decided';
  readonly progress: number;
  readonly of: number;
  readonly error?: string;
  readonly batch_id: string;
  readonly source: source_view;
};

export const surprise_of = async (store: kv, ws: string, reviewer: string): Promise<batch_record | undefined> => {
  const rec = await store.get<surprise_record>(keys.surprise(ws, reviewer));
  return rec ? store.get<batch_record>(keys.batch(rec.batch_id)) : undefined;
};

/** Sent and not yet decided (a failed one doesn't count: the person may ask again). */
export const is_pending = (b: batch_record | undefined): b is batch_record => Boolean(b && b.status !== 'failed' && !b.revealed_at);

/** Deal the surprise drill, or return the one already on its way: one at a time per person. */
export const send_surprise = async (d: drill_deps, ws: string, account: string, library?: string): Promise<batch_record> => {
  const reviewer = await d.hash_id(account);
  const known = await surprise_of(d.store, ws, reviewer);
  if (is_pending(known)) return known;
  const b = await deal_blind(d, ws, account, library);
  await d.store.set(keys.surprise(ws, reviewer), { batch_id: b.batch_id, sent_at: d.now() } satisfies surprise_record);
  return b;
};

/** One loading step for the person's surprise drill, if it is still being set up. */
export const surprise_step = async (d: drill_deps, ws: string, account: string): Promise<batch_record | undefined> => {
  const b = await surprise_of(d.store, ws, await d.hash_id(account));
  return b?.status === 'loading' ? load_step(d, b.batch_id, account) : b;
};

/**
 * Look at the surprise drill's three decisions and score it once all three are in. The reviewer-status trigger does
 * this as each decision lands; this is the same reveal, for when the drill page is opened.
 */
export const surprise_check = async (d: drill_deps, ws: string, account: string): Promise<batch_record | undefined> => {
  const b = await surprise_of(d.store, ws, await d.hash_id(account));
  if (!b || b.status !== 'ready' || b.revealed_at) return b;
  await reveal(d, b.batch_id, account);
  return d.store.get<batch_record>(keys.batch(b.batch_id));
};

/** What the drill page may know about it: how far it is, never its titles or which change is which. */
export const surprise_view_of = (b: batch_record | undefined): surprise_view | null =>
  b
    ? {
        status: b.revealed_at ? 'decided' : b.status,
        progress: b.progress,
        of: LOAD_STEPS,
        ...(b.error ? { error: b.error } : {}),
        batch_id: b.batch_id,
        source: library_of_batch(b).view,
      }
    : null;
