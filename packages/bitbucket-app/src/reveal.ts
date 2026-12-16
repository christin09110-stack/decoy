// The reveal: read the reviewer's own decisions and inline comments on the three trays, score them with the engine,
// and (once) record the sitting. The tray map leaves the server only when all three trays are decided.

import {
  bug_position,
  change_link,
  decision_of,
  file_order,
  fix_link,
  gauges,
  issue_link,
  lit_hunks,
  may_read_results,
  may_unseal,
  parse_diff,
  score_batch,
  source_lines,
  strip_text,
  tally,
  TRAY_LETTERS,
} from '@decoy/core';
import type { comment_position, decision, parsed_file, sitting, tray_letter, tray_result } from '@decoy/core';
import type { bb, bb_comment, bb_pr } from './bb_rest';
import { library_of_batch } from './drill';
import { keys, update } from './store';
import type { batch_record, kv, team_record } from './store';

export type reveal_deps = {
  readonly store: kv;
  readonly bb: bb;
  readonly now: () => string;
  readonly hash_id: (account_id: string) => Promise<string>;
};

export const decision_from_pr = (pr: Pick<bb_pr, 'state' | 'participants'>, account_id: string): decision => {
  if (pr.state === 'MERGED') return 'merged';
  const me = (pr.participants ?? []).find((p) => p.user?.account_id === account_id);
  return decision_of(me ? { approved: Boolean(me.approved), state: me.state ?? null } : undefined);
};

/** The reviewer's own inline comments, reduced to positions. Replies sit where their thread sits. */
export const positions_from_comments = (comments: readonly bb_comment[], account_id: string): comment_position[] => {
  const by_id = new Map(comments.map((c) => [c.id, c]));
  return comments.flatMap((c) => {
    if (c.deleted || c.user?.account_id !== account_id) return [];
    const root = (c.parent && by_id.get(c.parent.id)) || c;
    const inline = root.inline;
    if (!inline?.path) return [];
    if (typeof inline.to === 'number') return [strip_text({ path: inline.path, line: inline.to, side: 'new' as const })];
    if (typeof inline.from === 'number') return [strip_text({ path: inline.path, line: inline.from, side: 'old' as const })];
    return [];
  });
};

export type tray_reading = { readonly tray: tray_letter; readonly decision: decision; readonly comments: readonly comment_position[]; readonly url: string };

export const read_trays = async (api: bb, b: batch_record, account_id: string): Promise<tray_reading[]> =>
  Promise.all(
    TRAY_LETTERS.map(async (tray) => {
      const id = b.prs[tray];
      if (!id) return { tray, decision: 'none' as decision, comments: [], url: '' };
      const known = b.decisions?.[tray];
      const [pr, comments] = await Promise.all([api.get_pr(b.workspace, b.repo_slug, id), api.comments(b.workspace, b.repo_slug, id)]);
      return {
        tray,
        decision: known === 'merged' ? 'merged' : decision_from_pr(pr, account_id),
        comments: positions_from_comments(comments, account_id),
        url: pr.links?.html?.href ?? '',
      };
    }),
  );

export type sealed_reveal = { readonly sealed: true; readonly decided: Readonly<Record<tray_letter, boolean>>; readonly decisions: Readonly<Record<tray_letter, decision>> };

export type open_reveal = {
  readonly sealed: false;
  readonly decoy_tray: tray_letter;
  readonly trays: readonly (tray_result & { title: string; url: string; lines: number; files: number })[];
  readonly decoy: {
    readonly key: string;
    readonly key_url: string | null;
    readonly pr: number;
    readonly pr_url: string | null;
    readonly original_subject: string;
    readonly merged_on: string;
    readonly fix_pr: number | null;
    readonly fix_url: string | null;
    readonly fix_subject: string;
    readonly fixed_on: string;
    readonly days_to_fix: number;
    readonly bug_note: string;
    readonly broken: readonly { path: string; line: number }[];
    readonly diff: readonly parsed_file[];
    readonly lit: readonly parsed_file[];
    readonly fix_diff: readonly parsed_file[];
    readonly your_lines: readonly comment_position[];
    /** Which library the drill came from, and how to word it. */
    readonly library: string;
    /** How the change's own reviewers treated it (Kafka's library); null for any other library. */
    readonly kafka_review: { approvers: number; inline_comments: number; comment_near_broken_lines: boolean; comment_about_the_bug?: string | null } | null;
    readonly agent: { caught: number; runs: number } | null;
  };
  readonly position: { index: number; of: number; third: string; your_files: readonly number[] };
  readonly you: ReturnType<typeof gauges> & { sittings: number };
};

export type reveal_result = sealed_reveal | open_reveal | { readonly forbidden: true };

const personal_sittings = async (store: kv, b: batch_record): Promise<sitting[]> => {
  const team = await store.get<team_record>(keys.team(b.workspace));
  const mine = new Set((await store.get<string[]>(keys.reviewer_batches(b.workspace, b.reviewer))) ?? []);
  return (team?.sittings ?? []).filter((s) => mine.has(s.batch_id));
};

/** Record a finished sitting once: on the batch, and anonymously in the team's counts. */
export const record_sitting = async (d: reveal_deps, b: batch_record, s: sitting, decisions: Record<tray_letter, decision>): Promise<void> => {
  if (b.revealed_at) return;
  await d.store.set(keys.batch(b.batch_id), { ...b, revealed_at: d.now(), decisions });
  await update<team_record>(d.store, keys.team(b.workspace), (old) => ({
    reviewers: [...new Set([...(old?.reviewers ?? []), b.reviewer])],
    sittings: [...(old?.sittings ?? []).filter((x) => x.batch_id !== s.batch_id), s],
  }));
};

export const reveal = async (d: reveal_deps, batch_id: string, account_id: string): Promise<reveal_result> => {
  const b = await d.store.get<batch_record>(keys.batch(batch_id));
  if (!b || !may_read_results(await d.hash_id(account_id), b.reviewer)) return { forbidden: true };
  const readings = await read_trays(d.bb, b, account_id);
  const decisions = Object.fromEntries(readings.map((r) => [r.tray, r.decision])) as Record<tray_letter, decision>;
  if (!may_unseal(readings.map((r) => r.decision))) {
    return {
      sealed: true,
      decided: Object.fromEntries(readings.map((r) => [r.tray, r.decision !== 'none'])) as Record<tray_letter, boolean>,
      decisions,
    };
  }
  const lib = library_of_batch(b);
  const score = score_batch(
    readings.map((r) => {
      const item = lib.item(b.tray_map[r.tray]);
      return { tray: r.tray, kind: item.kind, item_id: item.item_id, files: file_order(item), broken: item.broken ?? [], decision: r.decision, comments: r.comments };
    }),
  );
  const decoy_tray = TRAY_LETTERS.find((t) => b.tray_map[t] === b.decoy) as tray_letter;
  const decoy = lib.item(b.decoy);
  const broken = decoy.broken ?? [];
  const pos = bug_position(file_order(decoy), broken);
  const decoy_reading = readings.find((r) => r.tray === decoy_tray) as tray_reading;
  const s: sitting = {
    batch_id: b.batch_id,
    decoy_item: b.decoy,
    hit: score.hit,
    false_alarms: score.false_alarms,
    controls: score.controls,
    bug_third: pos.third,
    sat_by: 'human',
    finished_at: d.now(),
    library: lib.id,
  };
  await record_sitting(d, b, s, decisions);
  const mine = await personal_sittings(d.store, b);
  const broken_paths = new Set(broken.map((x) => x.path));
  const fix = decoy.fix as NonNullable<typeof decoy.fix>;
  return {
    sealed: false,
    decoy_tray,
    trays: score.trays.map((t) => {
      const item = lib.item(t.item_id);
      return { ...t, title: item.title, url: readings.find((r) => r.tray === t.tray)?.url ?? '', lines: source_lines(item), files: item.files.length };
    }),
    decoy: {
      library: lib.id,
      key: decoy.key ?? '',
      key_url: issue_link(lib.source, decoy.key),
      pr: decoy.pr,
      pr_url: change_link(lib.source, decoy),
      original_subject: decoy.original_subject,
      merged_on: decoy.date.slice(0, 10),
      fix_pr: fix.pr,
      fix_url: fix_link(lib.source, fix),
      fix_subject: fix.subject,
      fixed_on: fix.date.slice(0, 10),
      days_to_fix: decoy.days_to_fix ?? 0,
      bug_note: decoy.bug_note ?? '',
      broken: broken.map((x) => ({ path: x.path, line: x.line })),
      diff: parse_diff(decoy.diff),
      lit: lit_hunks(parse_diff(decoy.diff), broken),
      fix_diff: parse_diff(fix.diff),
      your_lines: decoy_reading.comments.filter((c) => broken_paths.has(c.path)),
      // Kafka's own review of the change, from its public GitHub reviews; other libraries have no review record.
      kafka_review: lib.source.kind === 'kafka' ? (decoy.kafka_review ?? { approvers: 0, inline_comments: 0, comment_near_broken_lines: false }) : null,
      // Claude Code's sittings of this decoy, only where the library has an agent bench (Kafka's).
      agent: lib.agent(decoy.key),
    },
    position: { ...pos, your_files: score.trays.find((t) => t.tray === decoy_tray)?.commented_files ?? [] },
    you: { ...gauges(tally(mine)), sittings: mine.length },
  };
};

/** Called from the reviewer-status trigger: score as soon as the third decision lands, even if nobody opens the panel. */
export const settle_from_event = async (d: reveal_deps, repo_uuid: string, pr_id: number, actor_account_id: string): Promise<boolean> => {
  const link = await d.store.get<{ batch_id: string }>(keys.pr(repo_uuid, pr_id));
  if (!link) return false;
  const r = await reveal(d, link.batch_id, actor_account_id);
  return 'sealed' in r && r.sealed === false;
};
