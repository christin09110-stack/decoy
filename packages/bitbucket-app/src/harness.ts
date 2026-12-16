// Development-only end-to-end harness behind a webtrigger. It refuses to run unless DECOY_HARNESS=1 is set as a Forge
// variable in that environment (never in production). It drives the same services the UI does, and can act as a
// workspace member (asUser impersonation) to comment, approve or request changes on a tray.

import api, { assumeTrustedRoute } from '@forge/api';
import { bb_api } from './bb_rest';
import type { bb, send_fn } from './bb_rest';
import { current_batch, load_batch, load_step, start_sitting, view_of } from './drill';
import type { drill_deps } from './drill';
import { reveal } from './reveal';
import { keys } from './store';
import type { batch_record, repo_record } from './store';
import { card_view, team_view } from './team';

type wt_event = { queryParameters?: Record<string, string[] | string>; body?: string };

const q = (e: wt_event, k: string): string => {
  const v = e.queryParameters?.[k];
  return (Array.isArray(v) ? v[0] : v) ?? '';
};

const out = (status: number, body: unknown) => ({ statusCode: status, headers: { 'Content-Type': ['application/json'] }, body: JSON.stringify(body, null, 1) });

const send_as_user = (account_id: string): send_fn => async (method, path, body, content_type) => {
  const res = await api.asUser(account_id).requestBitbucket(assumeTrustedRoute(path), {
    method,
    headers: { Accept: 'application/json', ...(content_type ? { 'Content-Type': content_type } : {}) },
    ...(body !== undefined ? { body } : {}),
  });
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }
  return { status: res.status, body: parsed, text };
};

export const run_harness = async (e: wt_event, deps: drill_deps & { send_as_app: send_fn }) => {
  if (process.env.DECOY_HARNESS !== '1') return out(404, { error: 'not found' });
  const op = q(e, 'op');
  const account = q(e, 'account');
  const ws_slug = q(e, 'ws') || 'decoy-drills';
  try {
    const ws = (await deps.bb.workspace(ws_slug)).uuid;
    if (op === 'sit') {
      const b = await start_sitting(deps, ws, account);
      await load_batch(deps, b.batch_id, account);
      const fresh = (await deps.store.get<batch_record>(keys.batch(b.batch_id))) as batch_record;
      const repo = await deps.store.get<repo_record>(keys.repo(ws));
      return out(200, { batch: view_of(fresh, repo?.html ?? ''), ws });
    }
    if (op === 'start') {
      const b = await start_sitting(deps, ws, account);
      return out(200, { batch_id: b.batch_id });
    }
    if (op === 'step') {
      const b = await current_batch(deps.store, ws, await deps.hash_id(account));
      const r = b ? await load_step(deps, b.batch_id, account) : undefined;
      const repo = await deps.store.get<repo_record>(keys.repo(ws));
      return out(200, r ? view_of(r, repo?.html ?? '') : null);
    }
    if (op === 'status') {
      const b = await current_batch(deps.store, ws, await deps.hash_id(account));
      const repo = await deps.store.get<repo_record>(keys.repo(ws));
      return out(200, b ? view_of(b, repo?.html ?? '') : null);
    }
    if (op === 'reveal') return out(200, await reveal(deps, q(e, 'batch'), account));
    if (op === 'team') return out(200, await team_view(deps.store, ws, await deps.hash_id(account)));
    if (op === 'card') {
      const repo = (await deps.store.get<repo_record>(keys.repo(ws))) as repo_record;
      return out(200, await card_view(deps.store, deps.bb, ws, repo.uuid, repo.uuid, Number(q(e, 'pr')), account));
    }
    if (op === 'act') {
      // body: { pr, comments: [{path, line}], decision: 'approve' | 'request-changes' }
      const body = JSON.parse(e.body || '{}') as { pr: number; comments?: { path: string; line: number; text?: string }[]; decision?: string; repo?: string };
      const user: bb = bb_api(send_as_user(account));
      const repo = body.repo ?? 'decoy-drill-kafka';
      const results: unknown[] = [];
      for (const c of body.comments ?? []) {
        const r = await send_as_user(account)(
          'POST',
          `/2.0/repositories/${encodeURIComponent(ws)}/${repo}/pullrequests/${body.pr}/comments`,
          JSON.stringify({ content: { raw: c.text ?? 'Is this right?' }, inline: { path: c.path, to: c.line } }),
          'application/json',
        );
        results.push(r.status);
      }
      if (body.decision) {
        const path = `/2.0/repositories/${encodeURIComponent(ws)}/${repo}/pullrequests/${body.pr}/${body.decision === 'approve' ? 'approve' : 'request-changes'}`;
        results.push((await send_as_user(account)('POST', path)).status);
      }
      void user;
      return out(200, { results });
    }
    if (op === 'raw') return out(200, await deps.send_as_app('GET', q(e, 'path')));
    return out(400, { error: `unknown op ${op}` });
  } catch (err) {
    return out(500, { error: err instanceof Error ? err.stack ?? err.message : String(err) });
  }
};
