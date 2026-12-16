// Forge entry points for Decoy for Bitbucket. Thin: read the context, build the deps, call the services.

import api, { assumeTrustedRoute } from '@forge/api';
import { kvs } from '@forge/kvs';
import Resolver from '@forge/resolver';
import { createHash, randomBytes } from 'crypto';
import { bb_api } from './bb_rest';
import type { send_fn } from './bb_rest';
import { library_choices } from '@decoy/core/dist/src/libraries';
import { active_author, current_batch, library_of_batch, load_step, repo_key, start_sitting, toggle_author, view_of } from './drill';
import type { drill_deps } from './drill';
import { HEADLINE } from './headline';
import { reveal, settle_from_event } from './reveal';
import { keys } from './store';
import type { batch_record, kv, repo_record } from './store';
import { card_view, team_view } from './team';
import { merge_verdict, on_fulfilled } from './events';
import { run_harness } from './harness';
import { deal_round, dealing_of, members_via, set_dealing } from './dealing';
import { send_surprise, surprise_check, surprise_of, surprise_step, surprise_view_of } from './surprise';

const store: kv = {
  get: async <t>(k: string) => (await kvs.get(k)) as t | undefined,
  set: async (k, v) => {
    await kvs.set(k, v as never);
  },
  del: async (k) => {
    await kvs.delete(k);
  },
};

const send_as_app: send_fn = async (method, path, body, content_type) => {
  const res = await api.asApp().requestBitbucket(assumeTrustedRoute(path), {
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

const bb = bb_api(send_as_app);

let salt_cache: string | null = null;
const salt = async (): Promise<string> => {
  if (salt_cache) return salt_cache;
  const known = await store.get<string>(keys.salt());
  if (known) return (salt_cache = known);
  const fresh = randomBytes(16).toString('hex');
  await store.set(keys.salt(), fresh);
  return fresh;
};

const hash_id = async (account_id: string): Promise<string> =>
  createHash('sha256').update(`${await salt()}:${account_id}`).digest('hex').slice(0, 24);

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

const deps: drill_deps = {
  store,
  bb,
  now: () => new Date().toISOString(),
  rand: () => randomBytes(4).readUInt32BE(0) / 4294967296,
  hash_id,
  bb_as: (account_id: string) => bb_api(send_as_user(account_id)),
};

type ctx = {
  accountId?: string;
  workspaceId?: string;
  extension?: {
    workspace?: { uuid?: string; slug?: string };
    repository?: { uuid?: string; slug?: string; full_name?: string };
    pullRequest?: { id?: number | string };
    pullrequest?: { id?: number | string };
  };
};

const workspace_of = (c: ctx): string => {
  const e = c.extension ?? {};
  const from_name = e.repository?.full_name?.split('/')[0];
  const ws = e.workspace?.uuid ?? e.workspace?.slug ?? c.workspaceId ?? from_name;
  if (!ws) throw new Error('Decoy could not tell which workspace this is.');
  return ws.startsWith('{') || !/^[0-9a-f-]{36}$/i.test(ws) ? ws : `{${ws}}`;
};

const pr_id_of = (c: ctx): number => Number(c.extension?.pullRequest?.id ?? c.extension?.pullrequest?.id ?? 0);

const caller = (c: ctx): string => {
  if (!c.accountId) throw new Error('Sign in to Bitbucket to sit a drill.');
  return c.accountId;
};

const room = async (c: ctx) => {
  const ws = workspace_of(c);
  const me = caller(c);
  const reviewer = await hash_id(me);
  // Independent reads, in parallel: the first paint waits on the slowest one, not the sum. The page shows practice
  // drills; a drill dealt to the review queue stays out of it (the surprise drill shows only how far it is).
  const [b, author, dealing, team, surprise] = await Promise.all([
    current_batch(store, ws, reviewer, 'practice'),
    active_author(deps, ws),
    dealing_of(store, ws),
    team_view(store, ws, reviewer),
    surprise_of(store, ws, reviewer),
  ]);
  const repo = b ? await store.get<repo_record>(repo_key(ws, library_of_batch(b))) : undefined;
  return {
    libraries: library_choices(),
    surprise: surprise_view_of(surprise),
    dealing,
    author: { active: Boolean(author), is_you: author?.account_id === me, until: author ? new Date(Date.parse(author.since) + 14 * 86_400_000).toISOString().slice(0, 10) : null },
    headline: HEADLINE,
    batch: b ? view_of(b, repo?.html ?? '') : null,
    team,
  };
};

const resolver = new Resolver();

/** Logs how long each resolver call takes on the server, so slow first paints can be told apart from cold starts. */
const timed = <a extends unknown[], r>(name: string, fn: (...x: a) => Promise<r>) => async (...x: a): Promise<r> => {
  const t0 = Date.now();
  try {
    return await fn(...x);
  } finally {
    console.log(JSON.stringify({ at: 'timing', fn: name, ms: Date.now() - t0, warm: warm_calls++ > 0 }));
  }
};
let warm_calls = 0;

resolver.define('room', timed('room', async ({ context }) => room(context as ctx)));

const library_in = (payload: unknown): string | undefined => {
  const l = (payload as { library?: unknown } | undefined)?.library;
  return typeof l === 'string' && l ? l : undefined;
};

resolver.define('sit', timed('sit', async ({ payload, context }) => {
  const c = context as ctx;
  const drill = Number((payload as { drill?: number } | undefined)?.drill) || undefined;
  await start_sitting(deps, workspace_of(c), caller(c), 'practice', drill, library_in(payload));
  return room(c);
}));

resolver.define('load', timed('load', async ({ context }) => {
  const c = context as ctx;
  const ws = workspace_of(c);
  const b = await current_batch(store, ws, await hash_id(caller(c)), 'practice');
  if (b && b.status === 'loading') await load_step(deps, b.batch_id, caller(c));
  return room(c);
}));

resolver.define('surprise', timed('surprise', async ({ payload, context }) => {
  const c = context as ctx;
  await send_surprise(deps, workspace_of(c), caller(c), library_in(payload));
  return room(c);
}));

resolver.define('surprise_step', timed('surprise_step', async ({ context }) => {
  const c = context as ctx;
  await surprise_step(deps, workspace_of(c), caller(c));
  return room(c);
}));

resolver.define('surprise_check', timed('surprise_check', async ({ context }) => {
  const c = context as ctx;
  await surprise_check(deps, workspace_of(c), caller(c));
  return room(c);
}));

resolver.define('dealing', timed('dealing', async ({ payload, context }) => {
  const c = context as ctx;
  caller(c);
  await set_dealing(deps, workspace_of(c), Boolean((payload as { on?: boolean }).on));
  return room(c);
}));

resolver.define('volunteer', timed('volunteer', async ({ context }) => {
  const c = context as ctx;
  await toggle_author(deps, workspace_of(c), caller(c));
  return room(c);
}));

resolver.define('reveal', timed('reveal', async ({ payload, context }) => {
  const batch_id = String((payload as { batch_id?: string }).batch_id ?? '');
  return reveal(deps, batch_id, caller(context as ctx));
}));

resolver.define('panel', timed('panel', async ({ context }) => {
  const c = context as ctx;
  const ws = workspace_of(c);
  const repo_uuid = c.extension?.repository?.uuid ?? '';
  const pr_id = pr_id_of(c);
  const link = await store.get<{ batch_id: string; tray: string }>(keys.pr(repo_uuid, pr_id));
  if (link) {
    const [b, r] = await Promise.all([store.get<batch_record>(keys.batch(link.batch_id)), reveal(deps, link.batch_id, caller(c))]);
    const repo = b ? await store.get<repo_record>(repo_key(ws, library_of_batch(b))) : undefined;
    const mine = b && 'sealed' in r;
    return { kind: 'drill', tray: link.tray, batch_id: link.batch_id, reveal: r, ready: b?.status === 'ready', mode: b?.mode ?? 'practice', batch: mine && b ? view_of(b, repo?.html ?? '') : null };
  }
  return { kind: 'real', card: await card_view(store, bb, ws, repo_uuid, repo_uuid, pr_id, caller(c)) };
}));

resolver.define('card', timed('card', async ({ context }) => {
  const c = context as ctx;
  const repo_uuid = c.extension?.repository?.uuid ?? '';
  return card_view(store, bb, workspace_of(c), repo_uuid, repo_uuid, pr_id_of(c), caller(c));
}));

resolver.define('team', timed('team', async ({ context }) => {
  const c = context as ctx;
  return team_view(store, workspace_of(c), await hash_id(caller(c)));
}));

export const handler = resolver.getDefinitions();



type bb_event = {
  eventType?: string;
  actor?: { accountId?: string };
  repository?: { uuid?: string };
  pullrequest?: { id?: number; state?: string; source?: { branch?: string }; destination?: { branch?: string } };
};

/** Product events: a reviewer's decision may finish a sitting; a merged drill is a miss and its branches go. */
export const on_event = async (event: bb_event) => {
  const repo_uuid = event.repository?.uuid ?? '';
  const pr_id = event.pullrequest?.id ?? 0;
  if (event.eventType === 'avi:bitbucket:updated:pullrequest-reviewer-status' && event.actor?.accountId) {
    await settle_from_event({ store, bb, now: deps.now, hash_id }, repo_uuid, pr_id, event.actor.accountId);
  }
  if (event.eventType === 'avi:bitbucket:fulfilled:pullrequest') {
    await on_fulfilled({ store, bb }, repo_uuid, pr_id);
  }
};

/** Merge check (enforced on Premium): a drill pull request never merges. The target-branch rule is the real safety. */
export const merge_check = async (event: { pullrequest?: { source?: { branch?: { name?: string } }; destination?: { branch?: { name?: string } } } }) =>
  merge_verdict(event.pullrequest?.source?.branch?.name ?? '', event.pullrequest?.destination?.branch?.name ?? '');

/** Development-only harness (refuses unless DECOY_HARNESS=1 in that environment). */
export const harness = async (event: { queryParameters?: Record<string, string[] | string>; body?: string }) =>
  run_harness(event, { ...deps, send_as_app });

/** Daily: deal unasked drills in workspaces that turned dealing on (one batch per member per fortnight). */
export const daily_deal = async () => {
  const n = await deal_round(deps, members_via(bb));
  console.log(JSON.stringify({ at: 'daily_deal', dealt: n }));
};
