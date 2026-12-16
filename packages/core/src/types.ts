// Shapes shared by every surface. Data fields are snake_case on purpose: they cross the Forge bridge and KVS as-is.

export type tray_letter = 'A' | 'B' | 'C';
export const TRAY_LETTERS: readonly tray_letter[] = ['A', 'B', 'C'];

export type item_kind = 'decoy' | 'control';

export type diff_file = {
  readonly path: string;
  readonly status: 'A' | 'M' | 'D';
  readonly added: number;
  readonly deleted: number;
};

export type broken_line = { readonly path: string; readonly line: number; readonly text: string };

export type library_item = {
  readonly item_id: string;
  readonly kind: item_kind;
  readonly pr: number;
  readonly sha: string;
  readonly parent_sha: string;
  readonly date: string;
  readonly module: string;
  readonly original_subject: string;
  readonly title: string;
  readonly description: string;
  readonly files: readonly diff_file[];
  readonly lines_changed: number;
  readonly diff: string;
  // decoys only
  readonly key?: string;
  readonly fix?: { readonly sha: string; readonly pr: number | null; readonly date: string; readonly subject: string; readonly diff: string };
  readonly days_to_fix?: number;
  readonly broken?: readonly broken_line[];
  readonly bug_note?: string;
  readonly kafka_review?: { readonly approvers: number; readonly inline_comments: number; readonly comment_near_broken_lines: boolean; readonly comment_about_the_bug?: string | null };
  // controls only
  readonly pairs_with?: string;
  readonly era_matched?: boolean;
};

export type library_batch = { readonly decoy: string; readonly controls: readonly [string, string] | readonly string[] };

/**
 * Where a library's changes come from. Kafka's drill_set.json has no `library` field (it is the default); a library
 * built by `pnpm decoy-library` names its repository and, optionally, link templates ({key}, {pr}, {sha}).
 */
export type library_source = {
  readonly kind: 'kafka' | 'team';
  readonly name: string;
  readonly sandbox_repo: string;
  readonly issue_url: string | null;
  readonly pr_url: string | null;
  readonly commit_url: string | null;
  /** Licence notice for the sandbox repository (an extra library in the default build carries its project's). */
  readonly notice?: string;
};

export type drill_set = {
  readonly source: string;
  readonly kafka_head: string;
  readonly rule: string;
  readonly library?: Partial<library_source> & { readonly kind: 'team'; readonly name: string };
  readonly items: readonly library_item[];
  readonly batches: readonly library_batch[];
};

/** An inline review comment reduced to its position. Comment text is never kept. */
export type comment_position = {
  readonly path: string;
  readonly line: number;
  readonly side: 'new' | 'old';
};

export type decision = 'approved' | 'changes_requested' | 'merged' | 'none';

export type verdict = 'caught' | 'sensed' | 'commented_approved' | 'missed' | 'correct_pass' | 'false_alarm' | 'undecided';

export type third = 'first' | 'middle' | 'last';

export type tray_result = {
  readonly tray: tray_letter;
  readonly kind: item_kind;
  readonly item_id: string;
  readonly decision: decision;
  readonly verdict: verdict;
  readonly near_lines: readonly number[];
  readonly commented_files: readonly number[];
};

export type sitting = {
  readonly batch_id: string;
  readonly decoy_item: string;
  readonly hit: boolean;
  readonly false_alarms: number;
  readonly controls: number;
  readonly bug_third: third;
  readonly sat_by: 'human' | 'agent';
  readonly finished_at: string;
  /** Which library the drill came from (Bitbucket app); absent on sittings recorded before there was a choice. */
  readonly library?: string;
};
