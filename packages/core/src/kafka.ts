// The Kafka measurement's hit rule (research/decoy/PREREG.md, scripts/score_reviews.py), written against the
// GitHub review payloads. The parity suite checks it against every row of scored.jsonl.

import { WINDOW } from './score';

export type gh_comment = {
  readonly id: number;
  readonly user: { readonly login: string } | null;
  readonly path: string;
  readonly line?: number | null;
  readonly original_line?: number | null;
  readonly start_line?: number | null;
  readonly original_start_line?: number | null;
  readonly in_reply_to_id?: number | null;
};

export type gh_review = { readonly state: string; readonly user: { readonly login: string } | null };

export type kafka_broken = { readonly orig_line: number; readonly path_in_B: string; readonly path_in_Fparent: string };

export type kafka_score = {
  readonly approved: boolean;
  readonly approvers: readonly string[];
  readonly hit: boolean;
  readonly hit_ids: readonly number[];
  readonly n_inline_nonauthor: number;
};

export const score_github_review = (
  author: string,
  broken: readonly kafka_broken[],
  reviews: readonly gh_review[],
  comments: readonly gh_comment[],
  window: number = WINDOW,
): kafka_score => {
  const approvers = [...new Set(reviews.filter((v) => v.state === 'APPROVED' && v.user && v.user.login !== author).map((v) => (v.user as { login: string }).login))].sort();
  const nonauthor = comments.filter((c) => c.user && c.user.login !== author);
  const by_id = new Map(comments.map((c) => [c.id, c]));
  const hit_ids = nonauthor.flatMap((c) => {
    const root = (c.in_reply_to_id != null ? by_id.get(c.in_reply_to_id) : undefined) ?? c;
    const end = root.line || root.original_line;
    if (end == null) return [];
    const start = root.start_line || root.original_start_line || end;
    return broken.some((b) => (root.path === b.path_in_B || root.path === b.path_in_Fparent) && start - window <= b.orig_line && b.orig_line <= end + window)
      ? [c.id]
      : [];
  });
  return { approved: approvers.length > 0, approvers, hit: hit_ids.length > 0, hit_ids, n_inline_nonauthor: nonauthor.length };
};
