import { gunzipSync } from 'zlib';
import drill_set_json from '../library/drill_set.json';
import { source_of, view_of_source } from './source';
import type { drill_set, library_item } from './types';

export const DRILL_SET = drill_set_json as unknown as drill_set;

/** Kafka by default; the team repository when the build bundled a `pnpm decoy-library` output (DECOY_LIBRARY). */
export const LIBRARY_SOURCE = source_of(DRILL_SET);
export const SOURCE_VIEW = view_of_source(LIBRARY_SOURCE);

export const item_by_id = (id: string): library_item => {
  const item = DRILL_SET.items.find((i) => i.item_id === id);
  if (!item) throw new Error(`no library item ${id}`);
  return item;
};

export type snapshot = { readonly base: Readonly<Record<string, string>>; readonly head: Readonly<Record<string, string | null>> };

let cache: Record<string, snapshot> | null = null;

/** File contents for one item, from the gzip blob. Loaded lazily: only the drill loader needs it. */
export const snapshot_of = (id: string): snapshot => {
  if (!cache) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { snapshots_b64 } = require('../library/snapshots.b64') as { snapshots_b64: string };
    cache = JSON.parse(gunzipSync(Buffer.from(snapshots_b64, 'base64')).toString('utf8')) as Record<string, snapshot>;
  }
  const s = cache[id];
  if (!s) throw new Error(`no snapshot for ${id}`);
  return s;
};

/** Diff file order for an item: the order Bitbucket lists them (by path). */
export const file_order = (item: Pick<library_item, 'files'>): string[] => item.files.map((f) => f.path);

import kafka_history_json from '../library/kafka_history.json';

export type kafka_history_row = {
  readonly key: string;
  readonly summary: string;
  readonly bug_created: string;
  readonly introduced_by_pr: number;
  readonly introduced_subject: string;
  readonly introduced_on: string;
  readonly fixed_by_pr: number | null;
  readonly fixed_on: string;
  readonly approvals: number;
  readonly lines_that_broke: number;
  readonly comment_near_lines: boolean;
};

export const KAFKA_HISTORY = (kafka_history_json as { rows: kafka_history_row[] }).rows;

/** The field text for one bug: what review did on the change that introduced it. */
export const slipped_text = (r: kafka_history_row): string =>
  r.comment_near_lines
    ? `Commented, shipped anyway: PR #${r.introduced_by_pr}, ${r.approvals} approval${r.approvals === 1 ? '' : 's'}, a review comment within 3 lines of the ${r.lines_that_broke} line${r.lines_that_broke === 1 ? '' : 's'} that broke`
    : `Missed: PR #${r.introduced_by_pr}, ${r.approvals} approval${r.approvals === 1 ? '' : 's'}, no comment on the ${r.lines_that_broke} line${r.lines_that_broke === 1 ? '' : 's'} that broke`;

import agent_bench_json from '../library/agent_bench.json';

/** Claude Code's sittings of the whole library (evidence/agent-bench), shown next to people's counts. */
export const AGENT_BENCH = agent_bench_json as {
  agent: string;
  sittings: number;
  hits: number;
  false_alarms: number;
  controls: number;
  runs: number;
  drills: number;
  per_decoy: Record<string, { caught: number; runs: number }>;
};

/** Across the decoys: on how many did Kafka's reviewers comment near the bug, and on how many about it. */
export const kafka_baseline = (items: readonly { kind: string; kafka_review?: { comment_near_broken_lines: boolean; comment_about_the_bug?: string | null } }[]) => {
  const decoys = items.filter((i) => i.kind === 'decoy');
  return {
    decoys: decoys.length,
    near: decoys.filter((d) => d.kafka_review?.comment_near_broken_lines).length,
    about: decoys.filter((d) => d.kafka_review?.comment_about_the_bug === 'Yes').length,
  };
};
