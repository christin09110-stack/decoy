// "Sit a drill": pick the reviewer's next batch, then (in a queue job) put three real changes into the
// sandbox repo as three pull requests that each target their own drill/base-* branch.

import {
  assign_trays,
  batch_order,
  branch_names,
  DRILL_SET,
  is_safe_target,
  item_by_id,
  LIBRARY_SOURCE,
  make_token,
  source_lines,
  next_batch,
  snapshot_of,
  TRAY_LETTERS,
} from '@decoy/core';
import type { library_item, library_source, tray_letter } from '@decoy/core';
import type { bb } from './bb_rest';
import { keys, LOAD_STEPS, update } from './store';
import type { author_record, batch_record, kv, repo_record } from './store';

export const DRILL_REPO = LIBRARY_SOURCE.sandbox_repo;

export type drill_deps = {
  readonly store: kv;
  readonly bb: bb;
  readonly now: () => string;
  readonly rand: () => number;
  readonly hash_id: (account_id: string) => Promise<string>;
  /** Bitbucket as a given member (Forge asUser). Present when the app may act for an opted-in drill author. */
  readonly bb_as?: (account_id: string) => bb;
};

export const AUTHOR_TERM_MS = 14 * 86_400_000;

export const active_author = async (d: Pick<drill_deps, 'store' | 'now'>, ws: string): Promise<author_record | undefined> => {
  const a = await d.store.get<author_record>(keys.author(ws));
  return a && Date.parse(d.now()) - Date.parse(a.since) < AUTHOR_TERM_MS ? a : undefined;
};

/** Volunteer (or stand down) as drill author for the next fortnight. */
export const toggle_author = async (d: Pick<drill_deps, 'store' | 'now'>, ws: string, account_id: string): Promise<boolean> => {
  const a = await active_author(d, ws);
  if (a?.account_id === account_id) {
    await d.store.del(keys.author(ws));
    return false;
  }
  if (a) throw new Error('Someone has already volunteered this fortnight.');
  await d.store.set(keys.author(ws), { account_id, since: d.now() });
  return true;
};

const KAFKA_README = `# kafka-sandbox

Files from the Apache Kafka project (https://github.com/apache/kafka), used for code review practice. Pull requests
here target their own base branches and are never merged into anything that ships.

Apache License 2.0. See NOTICE.
`;

const KAFKA_NOTICE = `Apache Kafka
Copyright 2025 The Apache Software Foundation.

This product includes software developed at
The Apache Software Foundation (https://www.apache.org/).

Files on drill branches are unmodified files from the apache/kafka git history, licensed under the Apache License,
Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0).
`;

/** README and NOTICE for the sandbox repository. Kafka's carry the Apache notice; a team library's name its repository. */
export const sandbox_files = (src: library_source): { 'README.md': string; NOTICE: string } =>
  src.kind === 'kafka'
    ? { 'README.md': KAFKA_README, NOTICE: KAFKA_NOTICE }
    : {
        'README.md': `# ${src.sandbox_repo}\n\nFiles from the ${src.name} repository, used for code review practice. Pull requests\nhere target their own base branches and are never merged into anything that ships.\n`,
        NOTICE: `Files on drill branches are unmodified files from the ${src.name} git history, under that repository's own licence.\n`,
      };

export const sandbox_description = (src: library_source): string => `${src.kind === 'kafka' ? 'Apache Kafka' : src.name} files for review practice.`;

export type drill_mode = 'practice' | 'queue';

/** The pull request title is the change's own (cleaned) title in both modes: nothing marks one of the three. */
export const pr_title = (item: Pick<library_item, 'title'>): string => item.title;

/**
 * The pull request description is the change's own, in every mode, so nothing marks one of the three. Kafka commits
 * with no body get a factual list of the files they touch instead of an empty description.
 */
export const pr_description = (_mode: drill_mode, item: Pick<library_item, 'description' | 'files'>): string =>
  item.description || `Changes ${item.files.map((f) => f.path.split('/').pop()).join(', ')}.`;

/** The batch view the drill room may see: no tray map, no item ids. */
export type batch_view = {
  readonly batch_id: string;
  readonly status: batch_record['status'];
  readonly progress: number;
  readonly of: number;
  readonly error?: string;
  readonly revealed: boolean;
  readonly mode: drill_mode;
  readonly trays: readonly { tray: tray_letter; pr_id?: number; url?: string; title: string; files: number; lines: number }[];
};

export const view_of = (b: batch_record, repo_html: string): batch_view => ({
  batch_id: b.batch_id,
  status: b.status,
  progress: b.progress,
  of: LOAD_STEPS,
  ...(b.error ? { error: b.error } : {}),
  revealed: Boolean(b.revealed_at),
  mode: b.mode ?? 'practice',
  trays: TRAY_LETTERS.map((t) => {
    const item = item_by_id(b.tray_map[t]);
    const pr_id = b.prs[t];
    return {
      tray: t,
      ...(pr_id ? { pr_id, url: `${repo_html}/pull-requests/${pr_id}` } : {}),
      title: item.title,
      files: item.files.length,
      lines: source_lines(item),
    };
  }),
});

export const sat_decoys = async (store: kv, ws: string, reviewer: string): Promise<string[]> => {
  const ids = (await store.get<string[]>(keys.reviewer_batches(ws, reviewer))) ?? [];
  const batches = await Promise.all(ids.map((id) => store.get<batch_record>(keys.batch(id))));
  return batches.flatMap((b) => (b && b.status !== 'failed' ? [b.decoy] : []));
};

export const current_batch = async (store: kv, ws: string, reviewer: string): Promise<batch_record | undefined> => {
  const ids = (await store.get<string[]>(keys.reviewer_batches(ws, reviewer))) ?? [];
  const last = ids[ids.length - 1];
  return last ? store.get<batch_record>(keys.batch(last)) : undefined;
};

/** Start a sitting. If one is already loading, return it rather than dealing a second. */
/**
 * Start a sitting. `drill` (1-9, the library order) lets a person choose which drill to sit; without it they get the
 * next one they haven't sat.
 */
export const start_sitting = async (d: drill_deps, ws: string, account_id: string, mode: drill_mode = 'practice', drill?: number): Promise<batch_record> => {
  const reviewer = await d.hash_id(account_id);
  const author = await active_author(d, ws);
  if (author?.account_id === account_id) {
    throw new Error('You are the drill author this fortnight, so you sit no drills until your turn ends. Stand down to sit one.');
  }
  const current = await current_batch(d.store, ws, reviewer);
  if (current && current.status === 'loading') return current;
  const order = batch_order(DRILL_SET.batches, DRILL_SET.items);
  const chosen = drill && Number.isInteger(drill) && drill >= 1 && drill <= order.length ? order[drill - 1] : undefined;
  const pick = chosen ?? next_batch(DRILL_SET.batches, DRILL_SET.items, await sat_decoys(d.store, ws, reviewer));
  if (!pick) throw new Error('The drill library is empty.');
  const token = make_token(d.rand);
  const record: batch_record = {
    batch_id: token,
    token,
    workspace: ws,
    repo_slug: DRILL_REPO,
    mode,
    repo_uuid: '',
    decoy: pick.decoy,
    tray_map: assign_trays(pick, token),
    reviewer,
    status: 'loading',
    progress: 0,
    prs: {},
    created_at: d.now(),
  };
  await d.store.set(keys.batch(token), record);
  await update<string[]>(d.store, keys.reviewer_batches(ws, reviewer), (old) => [...(old ?? []), token]);
  return record;
};

/** Find or create the sandbox repo, with README, NOTICE and LICENSE on main. */
export const ensure_repo = async (d: Pick<drill_deps, 'bb' | 'store'>, ws: string): Promise<repo_record> => {
  const known = await d.store.get<repo_record>(keys.repo(ws));
  const live = await d.bb.get_repo(ws, DRILL_REPO);
  if (known && live && live.uuid === known.uuid) return known;
  const repo = live ?? (await d.bb.create_repo(ws, DRILL_REPO, sandbox_description(LIBRARY_SOURCE)));
  const main = await d.bb.branch_head(ws, DRILL_REPO, 'main');
  if (!main) {
    await d.bb.commit(ws, DRILL_REPO, { branch: 'main', message: 'Add README and NOTICE', files: sandbox_files(LIBRARY_SOURCE) });
  }
  const rec: repo_record = { workspace: ws, slug: repo.slug, uuid: repo.uuid, html: repo.links?.html?.href ?? `https://bitbucket.org/${ws}/${DRILL_REPO}` };
  await d.store.set(keys.repo(ws), rec);
  return rec;
};

const step = (d: Pick<drill_deps, 'store'>, id: string, patch: Partial<batch_record>) =>
  update<batch_record>(d.store, keys.batch(id), (old) => ({ ...(old as batch_record), ...patch }));

/** Put one tray up: base branch with the parent's files, head branch with the change, PR head → base. */
const load_tray = async (d0: drill_deps, repo: repo_record, b: batch_record, tray: tray_letter, main: string, reviewer_uuids: readonly string[], as_author?: bb) => {
  const d = as_author ? { ...d0, bb: as_author } : d0;
  const item = item_by_id(b.tray_map[tray]);
  const snap = snapshot_of(item.item_id);
  const names = branch_names(b.token, tray, b.mode ?? 'practice', item.title);
  const ws = b.workspace;
  if (!is_safe_target(names.base, 'main')) throw new Error(`refusing unsafe target ${names.base}`);
  const base_files = Object.fromEntries(Object.entries(snap.base));
  if (Object.keys(base_files).length > 0) {
    await d.bb.commit(ws, repo.slug, { branch: names.base, parent: main, message: 'Starting point', files: base_files });
  } else {
    await d.bb.create_branch(ws, repo.slug, names.base, main);
  }
  const base_head = await d.bb.branch_head(ws, repo.slug, names.base);
  if (!base_head) throw new Error(`branch ${names.base} did not appear`);
  const head_files = Object.fromEntries(Object.entries(snap.head).filter((e): e is [string, string] => typeof e[1] === 'string'));
  const deleted = Object.entries(snap.head).filter(([, v]) => v === null).map(([p]) => p);
  await d.bb.commit(ws, repo.slug, { branch: names.head, parent: base_head, message: item.title, files: head_files, deleted });
  const pr = await d.bb.open_pr(ws, repo.slug, {
    title: pr_title(item),
    description: pr_description(b.mode ?? 'practice', item),
    source: names.head,
    destination: names.base,
    reviewer_uuids,
  });
  await d.store.set(keys.pr(repo.uuid, pr.id), { batch_id: b.batch_id, tray });
  return pr.id;
};

/**
 * One step of loading, small enough for one resolver call: step 1 sets up the repo, steps 2-4 put up trays A, B, C.
 * The drill room calls this until the batch is ready, so a closed tab simply resumes next time. A step that is
 * already running (claimed in the last 40 seconds) is not started twice.
 */
export const load_step = async (d: drill_deps, batch_id: string, account_id: string): Promise<batch_record | undefined> => {
  const b0 = await d.store.get<batch_record>(keys.batch(batch_id));
  if (!b0 || b0.status !== 'loading') return b0;
  if (b0.claimed_at && Date.parse(d.now()) - Date.parse(b0.claimed_at) < 40_000) return b0;
  const b = await step(d, batch_id, { claimed_at: d.now() });
  try {
    if (b.progress < 2) {
      const repo = await ensure_repo(d, b.workspace);
      const uuid = await d.bb.user_uuid(account_id);
      return await step(d, batch_id, { repo_uuid: repo.uuid, repo_slug: repo.slug, reviewer_uuid: uuid ?? '', progress: 2, claimed_at: '' });
    }
    const repo = (await d.store.get<repo_record>(keys.repo(b.workspace))) as repo_record;
    const main = await d.bb.branch_head(b.workspace, repo.slug, 'main');
    if (!main) throw new Error('the drill repo has no main branch');
    const tray = TRAY_LETTERS.find((t) => !b.prs[t]);
    if (!tray) return await step(d, batch_id, { status: 'ready', progress: LOAD_STEPS, claimed_at: '' });
    const author = await active_author(d, b.workspace);
    const as_author = author && author.account_id !== account_id && d.bb_as ? d.bb_as(author.account_id) : undefined;
    const pr_id = await load_tray(d, repo, b, tray, main, b.reviewer_uuid ? [b.reviewer_uuid] : [], as_author);
    const prs = { ...b.prs, [tray]: pr_id };
    const done = TRAY_LETTERS.every((t) => prs[t]);
    return await step(d, batch_id, { prs, progress: done ? LOAD_STEPS : b.progress + 3, status: done ? 'ready' : 'loading', claimed_at: '' });
  } catch (e) {
    return step(d, batch_id, { status: 'failed', error: e instanceof Error ? e.message : String(e), claimed_at: '' });
  }
};

/** Run every remaining step (tests and the harness). */
export const load_batch = async (d: drill_deps, batch_id: string, account_id: string): Promise<void> => {
  for (let i = 0; i < 6; i++) {
    const b = await load_step(d, batch_id, account_id);
    if (!b || b.status !== 'loading') return;
  }
};
