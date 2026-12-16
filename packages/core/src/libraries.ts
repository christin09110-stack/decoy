// Every drill library this build carries. The primary one is Kafka's (or the team library a DECOY_LIBRARY build
// bundled); the default build adds Apache Commons Lang (libraries/commons-lang, from `pnpm decoy-library`).
// Not re-exported from the index: only the Bitbucket app deals from more than one library, so the Jira bundle
// doesn't carry Lang's data. Import it as '@decoy/core/dist/src/libraries'.

import { brotliDecompressSync } from 'zlib';
import bundled_json = require('../libraries/bundled.json');
import lang_json = require('../libraries/commons-lang/drill_set.json');
import { batch_order } from './batch';
import { AGENT_BENCH, DRILL_SET, LIBRARY_SOURCE, snapshot_of } from './library';
import type { snapshot } from './library';
import { source_of, view_of_source } from './source';
import type { source_view } from './source';
import type { drill_set, library_batch, library_item, library_source } from './types';

export type agent_record = { readonly caught: number; readonly runs: number };

export type bundled_library = {
  readonly id: string;
  readonly set: drill_set;
  readonly source: library_source;
  readonly view: source_view;
  /** Drill numbering: drill n is order[n - 1]. */
  readonly order: readonly library_batch[];
  readonly decoys: number;
  readonly item: (item_id: string) => library_item;
  readonly snapshot: (item_id: string) => snapshot;
  /** Claude Code's sittings of this decoy, where the library has them (Kafka's agent bench). */
  readonly agent: (key: string | undefined) => agent_record | null;
};

export const make_library = (
  id: string,
  set: drill_set,
  snapshot: (item_id: string) => snapshot,
  agent: Readonly<Record<string, agent_record>> = {},
  source: library_source = source_of(set),
): bundled_library => {
  const by_id = new Map(set.items.map((i) => [i.item_id, i]));
  return {
    id,
    set,
    source,
    view: view_of_source(source),
    order: batch_order(set.batches, set.items),
    decoys: set.items.filter((i) => i.kind === 'decoy').length,
    item: (item_id) => {
      const it = by_id.get(item_id);
      if (!it) throw new Error(`no library item ${item_id}`);
      return it;
    },
    snapshot,
    agent: (key) => (key ? (agent[key] ?? null) : null),
  };
};

/** Snapshots packed by scripts/bundle_library.js: brotli, then base64. */
export const decode_br64 = (b64: string): Record<string, snapshot> =>
  JSON.parse(brotliDecompressSync(Buffer.from(b64, 'base64')).toString('utf8')) as Record<string, snapshot>;

/** Decode a library's snapshots on first use only: a cold start that deals a Kafka drill never unpacks Lang's. */
export const lazy_snapshots = (load: () => Record<string, snapshot>): ((item_id: string) => snapshot) => {
  let cache: Record<string, snapshot> | null = null;
  return (item_id) => {
    cache ??= load();
    const s = cache[item_id];
    if (!s) throw new Error(`no snapshot for ${item_id}`);
    return s;
  };
};

/** The library the build was made with: Kafka's, with its agent bench, or a team's (id 'team', no agent rows). */
export const primary_of = (set: drill_set, source: library_source, snapshot: (item_id: string) => snapshot): bundled_library =>
  source.kind === 'kafka' ? make_library('kafka', set, snapshot, AGENT_BENCH.per_decoy, source) : make_library('team', set, snapshot, {}, source);

export const PRIMARY: bundled_library = primary_of(DRILL_SET, LIBRARY_SOURCE, snapshot_of);
export const PRIMARY_ID = PRIMARY.id;

const EXTRAS: Readonly<Record<string, () => bundled_library>> = {
  'commons-lang': () =>
    make_library(
      'commons-lang',
      lang_json as unknown as drill_set,
      lazy_snapshots(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { snapshots_br64 } = require('../libraries/commons-lang/snapshots.br64') as { snapshots_br64: string };
        return decode_br64(snapshots_br64);
      }),
    ),
};

/** The libraries listed in libraries/bundled.json, after the primary. A DECOY_LIBRARY build lists none. */
export const extras_of = (ids: readonly string[], known: Readonly<Record<string, () => bundled_library>> = EXTRAS): bundled_library[] =>
  ids.flatMap((id) => (known[id] ? [(known[id] as () => bundled_library)()] : []));

export const LIBRARIES: readonly bundled_library[] = [PRIMARY, ...extras_of((bundled_json as { extras: string[] }).extras)];

/** A library by id; no id (a record made before there was a choice) or an unknown one is the primary library. */
export const library_of = (id: string | undefined): bundled_library => LIBRARIES.find((l) => l.id === id) ?? PRIMARY;

/** What the drill page shows in its library choice. */
export type library_choice = { readonly id: string; readonly name: string; readonly drills: number; readonly decoys: number; readonly source: source_view };

export const library_choices = (libs: readonly bundled_library[] = LIBRARIES): library_choice[] =>
  libs.map((l) => ({ id: l.id, name: l.source.name, drills: l.order.length, decoys: l.decoys, source: l.view }));
