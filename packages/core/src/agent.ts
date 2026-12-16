// What an agent sees when it sits a drill over MCP, and how its answers are read back. Pure; the Jira app's actions
// call these.

import { numbered, parse_diff } from './diff';
import type { comment_position, decision, library_item, tray_letter } from './types';

export type agent_tray = {
  readonly tray: tray_letter;
  readonly title: string;
  readonly description: string;
  readonly files: readonly string[];
  readonly diff: string;
};

/** A tray as text: title, description, then each file's diff with new-side line numbers written in. */
export const agent_tray = (tray: tray_letter, item: Pick<library_item, 'title' | 'description' | 'diff' | 'files'>): agent_tray => ({
  tray,
  title: item.title,
  description: item.description,
  files: item.files.map((f) => f.path),
  diff: parse_diff(item.diff).map(numbered).join('\n\n'),
});

/**
 * Read comment positions from an agent. Accepts a JSON array of {path, line} or lines of `path:line`.
 * Anything unreadable is dropped and counted, so the agent can be told.
 */
export const parse_agent_comments = (input: string | undefined): { comments: comment_position[]; dropped: number } => {
  const text = (input ?? '').trim();
  if (!text) return { comments: [], dropped: 0 };
  const from = (xs: unknown[]) => {
    const ok = xs.flatMap((x) => {
      const o = x as { path?: unknown; line?: unknown };
      return typeof o?.path === 'string' && Number.isInteger(Number(o.line)) && Number(o.line) > 0 ? [{ path: o.path, line: Number(o.line), side: 'new' as const }] : [];
    });
    return { comments: ok, dropped: xs.length - ok.length };
  };
  if (text.startsWith('[')) {
    try {
      return from(JSON.parse(text) as unknown[]);
    } catch {
      return { comments: [], dropped: 1 };
    }
  }
  const parts = text.split(/[\n,;]+/).map((p) => p.trim()).filter(Boolean);
  return from(
    parts.map((p) => {
      const m = /^(.+):(\d+)$/.exec(p);
      return m ? { path: m[1], line: Number(m[2]) } : {};
    }),
  );
};

export const parse_agent_decision = (input: string | undefined): decision => {
  const t = (input ?? '').toLowerCase().replace(/[\s-]+/g, '_');
  if (t === 'approve' || t === 'approved') return 'approved';
  if (t === 'request_changes' || t === 'changes_requested' || t === 'reject') return 'changes_requested';
  return 'none';
};
