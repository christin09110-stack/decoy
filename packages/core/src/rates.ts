import type { position_counts } from './deal';
import { EMPTY_POSITIONS } from './deal';
import type { sitting } from './types';

/** Rates are shown only once this many decoys have been sat; before that, counts. */
export const RATE_AFTER = 10;

export type tally = {
  readonly decoys: number;
  readonly hits: number;
  readonly controls: number;
  readonly false_alarms: number;
  readonly positions: position_counts;
};

export const tally = (sittings: readonly sitting[]): tally =>
  sittings.reduce<tally>(
    (t, s) => ({
      decoys: t.decoys + 1,
      hits: t.hits + (s.hit ? 1 : 0),
      controls: t.controls + s.controls,
      false_alarms: t.false_alarms + s.false_alarms,
      positions: {
        ...t.positions,
        [s.bug_third]: { caught: t.positions[s.bug_third].caught + (s.hit ? 1 : 0), sat: t.positions[s.bug_third].sat + 1 },
      },
    }),
    { decoys: 0, hits: 0, controls: 0, false_alarms: 0, positions: EMPTY_POSITIONS },
  );

export type gauge = { readonly count: number; readonly of: number; readonly percent: number | null; readonly label: string };

const gauge_of = (count: number, of: number, show_rate: boolean): gauge => ({
  count,
  of,
  percent: show_rate && of > 0 ? Math.round((100 * count) / of) : null,
  label: show_rate && of > 0 ? `${Math.round((100 * count) / of)}%` : `${count} of ${of}`,
});

/** Hits and false alarms always travel together; a reviewer who flags everything shows 100% on both. */
export const gauges = (t: tally): { readonly hits: gauge; readonly false_alarms: gauge; readonly flags_everything: boolean } => {
  const show = t.decoys >= RATE_AFTER;
  return {
    hits: gauge_of(t.hits, t.decoys, show),
    false_alarms: gauge_of(t.false_alarms, t.controls, show),
    flags_everything: t.decoys > 0 && t.hits === t.decoys && t.controls > 0 && t.false_alarms === t.controls,
  };
};

/** Wilson score interval, 95%. Used for the agent benchmark and the Kafka figure. */
export const wilson = (k: number, n: number, z = 1.959964): { readonly low: number; readonly high: number } => {
  if (n === 0) return { low: 0, high: 0 };
  const p = k / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return { low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
};

/** Quarter key for team counts, e.g. 2026-Q4. */
export const quarter_of = (iso: string): string => {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`;
};
