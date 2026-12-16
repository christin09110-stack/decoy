import type { broken_line, comment_position, decision, item_kind, tray_letter, tray_result, verdict } from './types';

/** Same window as the Kafka measurement (research/decoy/PREREG.md): a comment within 3 lines of a later-fixed line. */
export const WINDOW = 3;

export const is_near = (c: comment_position, b: Pick<broken_line, 'path' | 'line'>, window: number = WINDOW): boolean =>
  c.side === 'new' && c.path === b.path && Math.abs(c.line - b.line) <= window;

/** Broken line numbers that have at least one reviewer comment within the window. */
export const near_lines = (
  comments: readonly comment_position[],
  broken: readonly Pick<broken_line, 'path' | 'line'>[],
  window: number = WINDOW,
): number[] => broken.filter((b) => comments.some((c) => is_near(c, b, window))).map((b) => b.line);

/**
 * A catch needs both: a comment within the window of a line the fix changed, and a request for changes.
 * Commenting on the bug and then approving it is what Kafka's own reviewers did; it is not a catch.
 */
export const decoy_verdict = (decided: decision, near: readonly number[]): verdict => {
  if (decided === 'merged') return 'missed';
  if (decided === 'changes_requested') return near.length > 0 ? 'caught' : 'sensed';
  if (decided === 'approved') return near.length > 0 ? 'commented_approved' : 'missed';
  return 'undecided';
};

/** Comments on a clean change are never an alarm; only a request for changes is. */
export const control_verdict = (decided: decision): verdict => {
  if (decided === 'approved') return 'correct_pass';
  if (decided === 'changes_requested') return 'false_alarm';
  if (decided === 'merged') return 'correct_pass';
  return 'undecided';
};

/** 1-based index of each file a comment sits on, in the order the diff lists them. */
export const commented_files = (files: readonly string[], comments: readonly comment_position[]): number[] =>
  files.flatMap((path, i) => (comments.some((c) => c.path === path) ? [i + 1] : []));

export type tray_input = {
  readonly tray: tray_letter;
  readonly kind: item_kind;
  readonly item_id: string;
  readonly files: readonly string[];
  readonly broken: readonly Pick<broken_line, 'path' | 'line'>[];
  readonly decision: decision;
  readonly comments: readonly comment_position[];
};

export const score_tray = (t: tray_input): tray_result => {
  const near = t.kind === 'decoy' ? near_lines(t.comments, t.broken) : [];
  return {
    tray: t.tray,
    kind: t.kind,
    item_id: t.item_id,
    decision: t.decision,
    verdict: t.kind === 'decoy' ? decoy_verdict(t.decision, near) : control_verdict(t.decision),
    near_lines: near,
    commented_files: commented_files(t.files, t.comments),
  };
};

export type batch_score = {
  readonly trays: readonly tray_result[];
  readonly complete: boolean;
  readonly hit: boolean;
  readonly false_alarms: number;
  readonly controls: number;
};

export const score_batch = (trays: readonly tray_input[]): batch_score => {
  const scored = trays.map(score_tray);
  const controls = scored.filter((t) => t.kind === 'control');
  return {
    trays: scored,
    complete: scored.every((t) => t.verdict !== 'undecided'),
    hit: scored.some((t) => t.verdict === 'caught'),
    false_alarms: controls.filter((t) => t.verdict === 'false_alarm').length,
    controls: controls.length,
  };
};

/** Reviewer's decision from Bitbucket participant state; a later request for changes wins over an approval. */
export const decision_of = (state: { approved: boolean; state: string | null } | undefined): decision => {
  if (!state) return 'none';
  if (state.state === 'changes_requested') return 'changes_requested';
  if (state.approved || state.state === 'approved') return 'approved';
  return 'none';
};
