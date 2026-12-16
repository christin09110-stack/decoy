import type { broken_line, comment_position, third } from './types';

/** Which third of the dealt file order a 1-based position falls in. */
export const third_of = (position: number, of: number): third => {
  if (of <= 1) return 'first';
  const frac = (position - 0.5) / of;
  if (frac < 1 / 3) return 'first';
  if (frac < 2 / 3) return 'middle';
  return 'last';
};

export type bug_position = { readonly index: number; readonly of: number; readonly third: third };

/** Where the first later-fixed line sits in the order the diff shows files. */
export const bug_position = (files: readonly string[], broken: readonly Pick<broken_line, 'path'>[]): bug_position => {
  const idx = files.findIndex((f) => broken.some((b) => b.path === f));
  const index = idx < 0 ? files.length : idx + 1;
  return { index, of: files.length, third: third_of(index, files.length) };
};

/** A file list rotated so it starts at `offset`. */
export const rotate = <t>(xs: readonly t[], offset: number): t[] => {
  if (xs.length === 0) return [];
  const k = ((offset % xs.length) + xs.length) % xs.length;
  return [...xs.slice(k), ...xs.slice(0, k)];
};

/**
 * Starting offsets spread evenly round the file list, one per reviewer (a cyclic Latin square: reviewer i reads
 * the list rotated by round(i*n/r)). Whenever r first-thirds can hold all n files, every file lands in someone's
 * first third.
 */
const offset_for = (i: number, n_files: number, n_reviewers: number): number =>
  Math.round((i * n_files) / Math.max(1, n_reviewers)) % Math.max(1, n_files);

export const start_offsets = (n_files: number, n_reviewers: number): number[] =>
  Array.from({ length: n_reviewers }, (_, i) => offset_for(i, n_files, n_reviewers));

export type position_counts = Readonly<Record<third, { readonly caught: number; readonly sat: number }>>;

export const EMPTY_POSITIONS: position_counts = {
  first: { caught: 0, sat: 0 },
  middle: { caught: 0, sat: 0 },
  last: { caught: 0, sat: 0 },
};

/** Weighting starts once the team has sat this many decoys; before that the deal is a plain rotation. */
export const WEIGHT_AFTER = 6;

const rate = (c: { caught: number; sat: number }): number => (c.sat === 0 ? 1 : c.caught / c.sat);

/** True when the team's own drills show it catches less in the last third than in the first. */
export const tail_is_weak = (p: position_counts): boolean => {
  const total = p.first.sat + p.middle.sat + p.last.sat;
  return total >= WEIGHT_AFTER && p.last.sat > 0 && rate(p.last) < rate(p.first);
};

export type hand = {
  readonly reviewer: string;
  readonly order: readonly string[];
  readonly start: string;
  readonly start_index: number;
  readonly weighted: boolean;
};

/**
 * Deal a real PR's files across its reviewers. Reviewers are sorted so the deal is stable whatever order the API
 * returns them in. When the tail is weak, the list is reversed first, so the files Bitbucket shows last are the ones
 * most often dealt first.
 */
export const deal = (files: readonly string[], reviewers: readonly string[], positions: position_counts = EMPTY_POSITIONS): hand[] => {
  const weighted = tail_is_weak(positions);
  const base = weighted ? [...files].reverse() : [...files];
  const people = [...new Set(reviewers)].sort();
  return people.map((reviewer, i) => {
    const order = rotate(base, offset_for(i, base.length, people.length));
    const start = order.length > 0 ? (order[0] as string) : '';
    return { reviewer, order, start, start_index: files.indexOf(start) + 1, weighted };
  });
};

export const hand_for = (hands: readonly hand[], reviewer: string): hand | undefined => hands.find((h) => h.reviewer === reviewer);

/** Files nobody has commented on yet, in the order the diff shows them. */
export const unplayed = (files: readonly string[], comments: readonly Pick<comment_position, 'path'>[]): string[] =>
  files.filter((f) => !comments.some((c) => c.path === f));

/** For a set of hands: is every file in somebody's first third? */
export const covers_first_thirds = (files: readonly string[], hands: readonly hand[]): boolean =>
  files.every((f) => hands.some((h) => third_of(h.order.indexOf(f) + 1, h.order.length) === 'first'));
