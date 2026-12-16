// Everything Decoy keeps, in Forge KVS. A store is a get/set/del record so tests can swap in a Map.
// Kept: batches (with the sealed tray map), sittings (verdicts and positions only), team counts, the drill repo.
// Never kept: comment text, names, emails.

import type { decision, sitting, tray_letter, tray_map } from '@decoy/core';

export type kv = {
  readonly get: <t>(key: string) => Promise<t | undefined>;
  readonly set: (key: string, value: unknown) => Promise<void>;
  readonly del: (key: string) => Promise<void>;
};

export type batch_status = 'loading' | 'ready' | 'failed';

export type batch_record = {
  readonly batch_id: string;
  readonly token: string;
  readonly workspace: string;
  readonly repo_slug: string;
  readonly repo_uuid: string;
  readonly decoy: string;
  readonly tray_map: tray_map; // sealed: no resolver returns it before the reviewer's three decisions are in
  readonly reviewer: string; // hashed account id
  readonly status: batch_status;
  readonly progress: number; // steps done, of LOAD_STEPS
  readonly prs: Partial<Record<tray_letter, number>>;
  readonly error?: string;
  readonly claimed_at?: string;
  readonly reviewer_uuid?: string;
  readonly created_at: string;
  readonly mode?: 'practice' | 'queue';
  /** Which bundled library the drill came from; absent on batches dealt before there was a choice (Kafka). */
  readonly library?: string;
  readonly revealed_at?: string;
  readonly decisions?: Partial<Record<tray_letter, decision>>;
};

/** The opted-in drill author: drill PRs are opened in their name for a fortnight. Stored as given (needed to act
 * as them); shown to nobody. */
export type author_record = { readonly account_id: string; readonly since: string };

export type repo_record = { readonly workspace: string; readonly slug: string; readonly uuid: string; readonly html: string };

export type team_record = {
  readonly reviewers: readonly string[]; // hashed ids, only to count team size
  readonly sittings: readonly sitting[];
};

/** KVS keys allow letters, digits and :._-# only, so Bitbucket's {uuid} braces are dropped. */
export const safe = (s: string): string => s.replace(/[^a-zA-Z0-9:._#-]/g, '');

export const keys = {
  salt: () => 'salt',
  /** The sandbox repository for a library. The primary (Kafka) keeps the key it always had. */
  repo: (ws: string, library?: string) => (library ? `repo:${safe(ws)}:${safe(library)}` : `repo:${safe(ws)}`),
  batch: (id: string) => `batch:${safe(id)}`,
  pr: (repo_uuid: string, pr_id: number) => `pr:${safe(repo_uuid)}:${pr_id}`,
  reviewer_batches: (ws: string, reviewer: string) => `reviewer:${safe(ws)}:${safe(reviewer)}`,
  team: (ws: string) => `team:${safe(ws)}`,
  sync: () => 'jira-sync',
  last_dealt: (ws: string, reviewer: string) => `dealt:${safe(ws)}:${safe(reviewer)}`,
  author: (ws: string) => `author:${safe(ws)}`,
  surprise: (ws: string, reviewer: string) => `surprise:${safe(ws)}:${safe(reviewer)}`,
} as const;

export const LOAD_STEPS = 11;

export const update = async <t>(store: kv, key: string, fn: (old: t | undefined) => t): Promise<t> => {
  const next = fn(await store.get<t>(key));
  await store.set(key, next);
  return next;
};
