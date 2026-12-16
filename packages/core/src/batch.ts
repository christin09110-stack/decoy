import type { library_batch, library_item, tray_letter } from './types';
import { TRAY_LETTERS } from './types';

/** mulberry32: small, fast, and the same on every runtime, so a seed always deals the same batch. */
export const prng = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** FNV-1a over a string: turns a batch token into a seed. */
export const hash32 = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
};

export const shuffle = <t>(xs: readonly t[], seed: number): t[] => {
  const next = prng(seed);
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j] as t, out[i] as t];
  }
  return out;
};

export const LIBRARY_SEED = 20261216;

const size_of = (items: readonly library_item[], id: string): number => items.find((i) => i.item_id === id)?.lines_changed ?? Infinity;

/**
 * The order batches are dealt in. First comes the batch whose decoy has the fewest changed lines (the frozen rule's
 * pick for the first sitting); the rest follow in seeded order.
 */
export const batch_order = (batches: readonly library_batch[], items: readonly library_item[], seed: number = LIBRARY_SEED): library_batch[] => {
  if (batches.length === 0) return [];
  const smallest = [...batches].sort((a, b) => size_of(items, a.decoy) - size_of(items, b.decoy) || a.decoy.localeCompare(b.decoy))[0] as library_batch;
  const rest = shuffle(
    batches.filter((b) => b !== smallest).sort((a, b) => a.decoy.localeCompare(b.decoy)),
    seed,
  );
  return [smallest, ...rest];
};

/** Next batch this reviewer has not sat; after the whole library, it starts again from the top. */
export const next_batch = (
  batches: readonly library_batch[],
  items: readonly library_item[],
  sat_decoys: readonly string[],
): library_batch | undefined => {
  const order = batch_order(batches, items);
  return order.find((b) => !sat_decoys.includes(b.decoy)) ?? order[0];
};

export type tray_map = Readonly<Record<tray_letter, string>>;

/** Assign the decoy and its two controls to trays A/B/C by the batch token. Sealed until the reveal. */
export const assign_trays = (batch: library_batch, token: string): tray_map => {
  const ids = shuffle([batch.decoy, ...batch.controls.slice(0, 2)], hash32(token));
  return { A: ids[0] as string, B: ids[1] as string, C: ids[2] as string };
};

export const tray_of = (map: tray_map, item_id: string): tray_letter | undefined => TRAY_LETTERS.find((t) => map[t] === item_id);

/** Lowercase token from random bytes; four characters is enough to keep branch names apart in one repo. */
export const make_token = (rand: () => number, length = 6): string => {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length }, () => alphabet[Math.floor(rand() * alphabet.length)]).join('');
};

/** A short branch slug from a title: lowercase words, at most five. */
export const slug_of = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 5)
    .join('-') || 'change';

/**
 * Practice drills use drill/… branches. Drills dealt into the review queue use ordinary-looking names: a feature
 * branch named after the change, into a `trunk-…` base (Kafka's own main branch is trunk), so the header gives
 * nothing away. Both bases are created by Decoy and never the repository's default branch.
 */
export const branch_names = (token: string, tray: tray_letter, mode: 'practice' | 'queue' = 'practice', title = ''): { readonly head: string; readonly base: string } => {
  const t = tray.toLowerCase();
  if (mode === 'queue') return { head: `${slug_of(title)}-${token}${t}`, base: `trunk-${token}${t}` };
  return { head: `drill/${token}-${t}`, base: `drill/base-${token}-${t}` };
};

export const QUEUE_BASE = /^trunk-[a-z2-9]{6}[abc]$/;

/** Era check used by the library tests: two dates within this many days count as the same era. */
export const ERA_DAYS = 183;

export const days_between = (a: string, b: string): number => Math.round(Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000);
