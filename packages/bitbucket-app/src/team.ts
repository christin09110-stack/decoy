// Team panel data. Counts only; no names; a lead sees team counts only when the team has three or more reviewers.

import { AGENT_BENCH, deal, EMPTY_POSITIONS, gauges, hand_for, MIN_TEAM, tally, team_gate, unplayed } from '@decoy/core';
import type { comment_position, hand, position_counts } from '@decoy/core';
import type { bb } from './bb_rest';
import { keys } from './store';
import type { batch_record, kv, team_record } from './store';

export type team_view = {
  readonly team_size: number;
  readonly min_team: number;
  readonly team: (ReturnType<typeof gauges> & { decoys: number; positions: position_counts }) | null;
  readonly hidden_reason: string | null;
  readonly you: ReturnType<typeof gauges> & { decoys: number; positions: position_counts };
  readonly agents: typeof AGENT_BENCH;
};

export const team_view = async (store: kv, ws: string, reviewer: string): Promise<team_view> => {
  const team = (await store.get<team_record>(keys.team(ws))) ?? { reviewers: [], sittings: [] };
  const mine = new Set((await store.get<string[]>(keys.reviewer_batches(ws, reviewer))) ?? []);
  const own = tally(team.sittings.filter((s) => mine.has(s.batch_id)));
  const gate = team_gate(team.reviewers.length);
  const all = tally(team.sittings);
  return {
    team_size: team.reviewers.length,
    min_team: MIN_TEAM,
    team: gate.visible ? { ...gauges(all), decoys: all.decoys, positions: all.positions } : null,
    hidden_reason: gate.visible ? null : gate.reason,
    you: { ...gauges(own), decoys: own.decoys, positions: own.positions },
    agents: AGENT_BENCH,
  };
};

export const team_positions = async (store: kv, ws: string): Promise<position_counts> => {
  const team = await store.get<team_record>(keys.team(ws));
  return team ? tally(team.sittings).positions : EMPTY_POSITIONS;
};

export type card_view =
  | { readonly kind: 'drill'; readonly tray: string; readonly files: readonly string[]; readonly batch_id: string; readonly revealed: boolean }
  | {
      readonly kind: 'deal';
      readonly files: readonly string[];
      readonly reviewers: number;
      readonly mine: hand | null;
      readonly unplayed: readonly string[];
      readonly weighted: boolean;
      readonly starts: readonly number[];
      readonly pr_url: string;
    };

/** The PR card: on a drill, which tray it is; on any other PR, the caller's hand and the files nobody has read. */
export const card_view = async (
  store: kv,
  api: bb,
  ws: string,
  repo: string,
  repo_uuid: string,
  pr_id: number,
  account_id: string,
): Promise<card_view> => {
  const link = await store.get<{ batch_id: string; tray: string }>(keys.pr(repo_uuid, pr_id));
  const [pr, stat, comments] = await Promise.all([api.get_pr(ws, repo, pr_id), api.diffstat(ws, repo, pr_id), api.comments(ws, repo, pr_id)]);
  const files = stat.map((s) => s.new?.path ?? s.old?.path ?? '').filter(Boolean);
  const b = link ? await store.get<batch_record>(keys.batch(link.batch_id)) : undefined;
  // A practice drill says what it is. A drill dealt into the queue looks like any other pull request until it's decided.
  if (link && ((b?.mode ?? 'practice') === 'practice' || b?.revealed_at)) {
    return { kind: 'drill', tray: link.tray, files, batch_id: link.batch_id, revealed: Boolean(b?.revealed_at) };
  }
  const reviewers = (pr.participants ?? []).filter((p) => p.role === 'REVIEWER' && p.user?.account_id).map((p) => p.user?.account_id as string);
  const hands = deal(files, reviewers, await team_positions(store, ws));
  const positions: comment_position[] = comments.flatMap((c) => (c.inline?.path ? [{ path: c.inline.path, line: c.inline.to ?? c.inline.from ?? 0, side: 'new' as const }] : []));
  return {
    kind: 'deal',
    files,
    reviewers: hands.length,
    mine: hand_for(hands, account_id) ?? null,
    unplayed: unplayed(files, positions),
    weighted: hands[0]?.weighted ?? false,
    starts: hands.map((h) => h.start_index),
    pr_url: pr.links?.html?.href ?? '',
  };
};
