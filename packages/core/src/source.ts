// What a library calls itself and where its changes link to. Kafka is the default; a team library built by
// `pnpm decoy-library` carries a `library` block in drill_set.json, and every surface words itself from this.

import type { drill_set, library_source } from './types';

export const KAFKA_SOURCE: library_source = {
  kind: 'kafka',
  name: 'Apache Kafka',
  sandbox_repo: 'kafka-sandbox',
  issue_url: 'https://issues.apache.org/jira/browse/{key}',
  pr_url: 'https://github.com/apache/kafka/pull/{pr}',
  commit_url: 'https://github.com/apache/kafka/commit/{sha}',
};

export const source_of = (ds: Pick<drill_set, 'library'>): library_source =>
  ds.library
    ? {
        kind: 'team',
        name: ds.library.name,
        sandbox_repo: ds.library.sandbox_repo || 'team-drills',
        issue_url: ds.library.issue_url ?? null,
        pr_url: ds.library.pr_url ?? null,
        commit_url: ds.library.commit_url ?? null,
        ...(ds.library.notice ? { notice: ds.library.notice } : {}),
      }
    : KAFKA_SOURCE;

const fill = (template: string | null, slot: string, value: string): string | null =>
  template ? template.replace(`{${slot}}`, encodeURIComponent(value)) : null;

export const issue_link = (s: library_source, key: string | undefined): string | null => (key ? fill(s.issue_url, 'key', key) : null);

export const pr_link = (s: library_source, pr: number | null | undefined): string | null => (pr ? fill(s.pr_url, 'pr', String(pr)) : null);

export const commit_link = (s: library_source, sha: string): string | null => fill(s.commit_url, 'sha', sha);

/** The fix: its pull request when it has one, else its commit. */
export const fix_link = (s: library_source, fix: { readonly pr: number | null; readonly sha: string }): string | null => pr_link(s, fix.pr) ?? commit_link(s, fix.sha);

/** The original change: its pull request when it has one, else its commit. */
export const change_link = (s: library_source, item: { readonly pr: number; readonly sha: string }): string | null => pr_link(s, item.pr) ?? commit_link(s, item.sha);

/** What the UI needs to word itself: whose changes these are and where the drill pull requests live. */
export type source_view = { readonly kafka: boolean; readonly name: string; readonly sandbox: string };

export const view_of_source = (s: library_source): source_view => ({ kafka: s.kind === 'kafka', name: s.name, sandbox: s.sandbox_repo });
