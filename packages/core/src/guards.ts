// The privacy and cost rules, as predicates every resolver must pass through. One test file per rule.

import type { library_item } from './types';

/** Rule 1: a person's results go to that person and nobody else. */
export const may_read_results = (caller: string | undefined, owner: string): boolean =>
  typeof caller === 'string' && caller.length > 0 && caller === owner;

/** Rule 2: leads see team counts only, and only when the team has at least this many reviewers. */
export const MIN_TEAM = 3;

export type team_gate = { readonly visible: true } | { readonly visible: false; readonly reason: string };

export const team_gate = (reviewers: number): team_gate =>
  reviewers >= MIN_TEAM ? { visible: true } : { visible: false, reason: `Too few reviewers to show a team rate (fewer than ${MIN_TEAM}).` };

/** Rule 3a: unasked drills are capped at one batch per reviewer per fortnight. Sitting one yourself is not capped. */
export const FORTNIGHT_MS = 14 * 86_400_000;

export const may_deal_unasked = (last_dealt_at: string | undefined, now: string): boolean =>
  last_dealt_at === undefined || Date.parse(now) - Date.parse(last_dealt_at) >= FORTNIGHT_MS;

/** Rule 3b: no drill change is over 150 lines of non-test source. */
export const MAX_SOURCE_LINES = 150;

const is_test_path = (p: string): boolean => /\/(test|tests|testFixtures)\//.test(p) || p.includes('test-common') || p.includes('jmh-benchmarks');
const is_source_path = (p: string): boolean => (p.endsWith('.java') || p.endsWith('.scala')) && !is_test_path(p);

export const source_lines = (item: Pick<library_item, 'files'>): number =>
  item.files.filter((f) => is_source_path(f.path)).reduce((n, f) => n + f.added + f.deleted, 0);

export const within_size = (item: Pick<library_item, 'files'>): boolean => source_lines(item) <= MAX_SOURCE_LINES;

/** Rule 5: a drill PR may only ever target a drill base branch, never the repo's default branch. */
export const is_safe_target = (destination: string, default_branch: string): boolean =>
  (destination.startsWith('drill/base-') || /^trunk-[a-z2-9]{6}[abc]$/.test(destination)) && destination !== default_branch;

/** The tray map stays sealed until every tray has a decision from that reviewer. */
export const may_unseal = (decisions: readonly string[]): boolean => decisions.length === 3 && decisions.every((d) => d !== 'none');

/** Rule 6: comment text is never stored, only where it sits. */
export const strip_text = <t extends { path: string; line: number; side: 'new' | 'old' }>(c: t): { path: string; line: number; side: 'new' | 'old' } => ({
  path: c.path,
  line: c.line,
  side: c.side,
});

/** Account ids are hashed before they are stored next to a sitting. */
export const reviewer_key = (account_id: string, salt: string, hash: (s: string) => string): string => hash(`${salt}:${account_id}`);
