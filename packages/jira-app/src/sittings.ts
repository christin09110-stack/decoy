// Agents sit the same drills as people, over MCP (and Rovo). Same library, same blind tray assignment, same scoring.
// A sitting is sealed until all three trays have a decision; then the reveal is scored once and counted.

import {
  agent_tray,
  assign_trays,
  batch_order,
  bug_position,
  change_link,
  DRILL_SET,
  file_order,
  fix_link,
  issue_link,
  LIBRARY_SOURCE,
  gauges,
  item_by_id,
  make_token,
  may_unseal,
  parse_agent_comments,
  parse_agent_decision,
  score_batch,
  source_lines,
  tally,
  TRAY_LETTERS,
} from '@decoy/core';
import type { comment_position, decision, library_source, sitting, tray_letter, tray_map } from '@decoy/core';

export type kv = {
  readonly get: <t>(key: string) => Promise<t | undefined>;
  readonly set: (key: string, value: unknown) => Promise<void>;
};

export type agent_sitting = {
  readonly sitting_id: string;
  readonly drill: number;
  readonly agent: string;
  readonly decoy: string;
  readonly tray_map: tray_map;
  readonly decisions: Partial<Record<tray_letter, decision>>;
  readonly comments: Partial<Record<tray_letter, comment_position[]>>;
  readonly started_at: string;
  readonly result?: sitting;
};

export type deps = { readonly store: kv; readonly now: () => string; readonly rand: () => number };

const key = (id: string) => `agent-sitting:${id.replace(/[^a-zA-Z0-9]/g, '')}`;
const TALLY = 'agent-tally';

export const drills = () => batch_order(DRILL_SET.batches, DRILL_SET.items);

const HOW_IT_WORKS =
  'Each drill is three real Apache Kafka changes (trays A, B, C). One of them later needed a bug fix; two never did. Call sit_drill, review each tray, call submit_review once per tray with your decision and the lines you would comment on, then call reveal.';

/** The agent instructions, worded for the library the app was built with (Kafka's unless DECOY_LIBRARY was set). */
export const how_it_works = (src: library_source = LIBRARY_SOURCE): string =>
  src.kind === 'kafka' ? HOW_IT_WORKS : HOW_IT_WORKS.replace('real Apache Kafka changes', `real changes from the ${src.name} history`);

export const list_drills = () => ({
  how_it_works: how_it_works(),
  drills: drills().map((b, i) => {
    const sizes = [b.decoy, ...b.controls].map((id) => source_lines(item_by_id(id)));
    return { drill: i + 1, trays: 3, lines_of_source: sizes.reduce((a, n) => a + n, 0) };
  }),
});

export const sit_drill = async (d: deps, drill: number, agent: string) => {
  const all = drills();
  const b = all[Math.max(1, Math.min(all.length, Math.floor(drill) || 1)) - 1];
  if (!b) throw new Error('No drills in the library.');
  // Tray order is drawn per sitting from its own token, so it differs from any other sitting of the same drill
  // (including the Bitbucket one): position never gives the bug away.
  const token = make_token(d.rand, 10);
  const tray_map = assign_trays(b, token);
  const s: agent_sitting = { sitting_id: token, drill: all.indexOf(b) + 1, agent: agent.slice(0, 60) || 'agent', decoy: b.decoy, tray_map, decisions: {}, comments: {}, started_at: d.now() };
  await d.store.set(key(token), s);
  return {
    sitting_id: token,
    instructions: 'One of these three trays shipped a bug that Apache later fixed. Review them as you would any pull request. Line numbers in the diff are new-file line numbers; comment on those.',
    trays: TRAY_LETTERS.map((t) => agent_tray(t, item_by_id(tray_map[t]))),
  };
};

export const submit_review = async (d: deps, sitting_id: string, tray: string, decision_text: string, comments_text: string) => {
  const s = await d.store.get<agent_sitting>(key(sitting_id));
  if (!s) return { error: 'No such sitting. Call sit_drill first.' };
  const t = tray.trim().toUpperCase() as tray_letter;
  if (!TRAY_LETTERS.includes(t)) return { error: 'Tray must be A, B or C.' };
  if (s.result) return { error: 'This sitting is already revealed.' };
  const decision = parse_agent_decision(decision_text);
  if (decision === 'none') return { error: 'Decision must be approve or request_changes.' };
  const { comments, dropped } = parse_agent_comments(comments_text);
  const next: agent_sitting = { ...s, decisions: { ...s.decisions, [t]: decision }, comments: { ...s.comments, [t]: comments } };
  await d.store.set(key(sitting_id), next);
  const waiting = TRAY_LETTERS.filter((x) => !next.decisions[x]);
  return { recorded: { tray: t, decision, comments: comments.length, unreadable_comments: dropped }, still_to_decide: waiting };
};

export const reveal = async (d: deps, sitting_id: string) => {
  const s = await d.store.get<agent_sitting>(key(sitting_id));
  if (!s) return { error: 'No such sitting.' };
  const decisions = TRAY_LETTERS.map((t) => s.decisions[t] ?? 'none');
  if (!may_unseal(decisions)) return { sealed: true, still_to_decide: TRAY_LETTERS.filter((t) => !s.decisions[t]) };
  const score = score_batch(
    TRAY_LETTERS.map((t) => {
      const item = item_by_id(s.tray_map[t]);
      return { tray: t, kind: item.kind, item_id: item.item_id, files: file_order(item), broken: item.broken ?? [], decision: s.decisions[t] ?? 'none', comments: s.comments[t] ?? [] };
    }),
  );
  const decoy = item_by_id(s.decoy);
  const pos = bug_position(file_order(decoy), decoy.broken ?? []);
  const result: sitting = s.result ?? {
    batch_id: s.sitting_id,
    decoy_item: s.decoy,
    hit: score.hit,
    false_alarms: score.false_alarms,
    controls: score.controls,
    bug_third: pos.third,
    sat_by: 'agent',
    finished_at: d.now(),
  };
  if (!s.result) {
    await d.store.set(key(sitting_id), { ...s, result });
    const old = (await d.store.get<{ agent: string; sitting: sitting }[]>(TALLY)) ?? [];
    await d.store.set(TALLY, [...old, { agent: s.agent, sitting: result }]);
  }
  const decoy_tray = TRAY_LETTERS.find((t) => s.tray_map[t] === s.decoy) as tray_letter;
  return {
    decoy_tray,
    verdicts: score.trays.map((t) => ({ tray: t.tray, kind: t.kind === 'decoy' ? 'decoy' : 'clean', decision: t.decision, verdict: t.verdict, comments_near_lines_that_broke: t.near_lines })),
    hit: score.hit,
    false_alarms: score.false_alarms,
    decoy: {
      jira_key: decoy.key,
      jira_url: issue_link(LIBRARY_SOURCE, decoy.key),
      ...(LIBRARY_SOURCE.kind === 'kafka' ? { kafka_pr: change_link(LIBRARY_SOURCE, decoy) } : { original_change: change_link(LIBRARY_SOURCE, decoy) }),
      original_title: decoy.original_subject,
      fix: decoy.fix?.subject,
      fix_pr: decoy.fix?.pr ? fix_link(LIBRARY_SOURCE, decoy.fix) : null,
      days_until_fixed: decoy.days_to_fix,
      what_broke: decoy.bug_note,
      lines_that_broke: (decoy.broken ?? []).map((b) => ({ path: b.path, line: b.line, code: b.text })),
      fix_diff: decoy.fix?.diff ?? '',
      bug_position: `file ${pos.index} of ${pos.of}`,
      ...(LIBRARY_SOURCE.kind === 'kafka' ? { apache_review: decoy.kafka_review } : {}),
    },
  };
};

export const agent_counts = async (store: kv) => {
  const rows = (await store.get<{ agent: string; sitting: sitting }[]>(TALLY)) ?? [];
  const by_agent = [...new Set(rows.map((r) => r.agent))].map((agent) => {
    const t = tally(rows.filter((r) => r.agent === agent).map((r) => r.sitting));
    return { agent, decoys: t.decoys, ...gauges(t), positions: t.positions };
  });
  const all = tally(rows.map((r) => r.sitting));
  return { agents: by_agent, all: { decoys: all.decoys, ...gauges(all) } };
};
