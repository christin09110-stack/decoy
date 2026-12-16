// An in-memory Bitbucket that answers the REST calls Decoy makes, so services run end to end in tests.
import type { bb_response, send_fn } from '../src/bb_rest';
import type { kv } from '../src/store';

type pr = {
  id: number;
  title: string;
  description: string;
  source: string;
  destination: string;
  state: 'OPEN' | 'MERGED' | 'DECLINED';
  participants: { user: { account_id: string; uuid: string }; role: string; approved: boolean; state: string | null }[];
  comments: { id: number; user: { account_id: string }; inline?: { path: string; to: number | null; from: number | null }; parent?: { id: number } }[];
};

export type fake_world = {
  repos: Map<string, { uuid: string; slug: string; branches: Map<string, string>; files: Map<string, Record<string, string>>; prs: pr[] }>;
  calls: { method: string; path: string }[];
  users: Map<string, string>;
  fail_on?: (method: string, path: string) => boolean;
};

export const new_world = (): fake_world => ({ repos: new Map(), calls: [], users: new Map([['acc-judge', '{judge-uuid}']]) });

const res = (status: number, body: unknown = null): bb_response => ({ status, body, text: body === null ? '' : JSON.stringify(body) });

let seq = 0;
const sha = () => `c${(++seq).toString(16).padStart(11, '0')}`;

export const fake_send = (w: fake_world): send_fn => async (method, path, body) => {
  w.calls.push({ method, path });
  if (w.fail_on?.(method, path)) return res(500, { error: { message: 'boom' } });
  const p = decodeURIComponent(path.split('?')[0] as string);
  const m = /^\/2\.0\/repositories\/([^/]+)\/([^/]+)(.*)$/.exec(p);
  if (p.startsWith('/2.0/users/')) {
    const uuid = w.users.get(p.slice('/2.0/users/'.length));
    return uuid ? res(200, { uuid }) : res(404);
  }
  if (p.startsWith('/2.0/workspaces/')) return res(200, { slug: 'ws', uuid: '{ws-uuid}', name: 'ws' });
  if (!m) return res(404);
  const [, , slug, rest] = m as unknown as [string, string, string, string];
  const repo = w.repos.get(slug);
  if (rest === '' && method === 'GET') return repo ? res(200, { uuid: repo.uuid, slug, links: { html: { href: `https://bitbucket.org/ws/${slug}` } } }) : res(404);
  if (rest === '' && method === 'POST') {
    const r = { uuid: `{repo-${slug}}`, slug, branches: new Map<string, string>(), files: new Map<string, Record<string, string>>(), prs: [] as pr[] };
    w.repos.set(slug, r);
    return res(200, { uuid: r.uuid, slug, links: { html: { href: `https://bitbucket.org/ws/${slug}` } } });
  }
  if (!repo) return res(404);
  if (rest === '/src' && method === 'POST') {
    const form = new URLSearchParams(body);
    const branch = form.get('branch') as string;
    const parent = form.get('parents');
    const base = parent ? { ...(repo.files.get(parent) ?? {}) } : {};
    for (const [k, v] of form.entries()) if (!['message', 'branch', 'parents', 'files'].includes(k)) base[k] = v;
    for (const del of form.getAll('files')) delete base[del];
    const c = sha();
    repo.files.set(c, base);
    repo.branches.set(branch, c);
    return res(201);
  }
  const br = /^\/refs\/branches\/?(.*)$/.exec(rest);
  if (br) {
    const name = br[1] as string;
    if (method === 'GET') return repo.branches.has(name) ? res(200, { target: { hash: repo.branches.get(name) } }) : res(404);
    if (method === 'DELETE') return repo.branches.delete(name) ? res(204) : res(404);
    if (method === 'POST') {
      const b = JSON.parse(body ?? '{}') as { name: string; target: { hash: string } };
      repo.branches.set(b.name, b.target.hash);
      return res(201, {});
    }
  }
  if (rest === '/pullrequests' && method === 'POST') {
    const b = JSON.parse(body ?? '{}') as { title: string; description: string; source: { branch: { name: string } }; destination: { branch: { name: string } }; reviewers: { uuid: string }[] };
    const id = repo.prs.length + 1;
    const participants = b.reviewers.map((r) => ({ user: { account_id: [...w.users].find(([, u]) => u === r.uuid)?.[0] ?? '', uuid: r.uuid }, role: 'REVIEWER', approved: false, state: null }));
    repo.prs.push({ id, title: b.title, description: b.description, source: b.source.branch.name, destination: b.destination.branch.name, state: 'OPEN', participants, comments: [] });
    return res(201, { id, title: b.title, state: 'OPEN' });
  }
  const prm = /^\/pullrequests\/(\d+)(\/.*)?$/.exec(rest);
  if (prm) {
    const pr = repo.prs.find((x) => x.id === Number(prm[1]));
    if (!pr) return res(404);
    const sub = prm[2] ?? '';
    if (sub === '') return res(200, { ...pr, source: { branch: { name: pr.source } }, destination: { branch: { name: pr.destination } }, links: { html: { href: `https://bitbucket.org/ws/${slug}/pull-requests/${pr.id}` } } });
    if (sub === '/comments') return res(200, { values: pr.comments });
    if (sub === '/diffstat') {
      const head = repo.files.get(repo.branches.get(pr.source) ?? '') ?? {};
      const base = repo.files.get(repo.branches.get(pr.destination) ?? '') ?? {};
      const paths = [...new Set([...Object.keys(head), ...Object.keys(base)])].filter((k) => head[k] !== base[k]).sort();
      return res(200, { values: paths.map((p2) => ({ new: { path: p2 } })) });
    }
  }
  return res(404);
};

/** A reviewer's actions, as Bitbucket would record them. */
export const act = (w: fake_world, slug: string, pr_id: number, account_id: string, a: { comments?: { path: string; line: number; side?: 'new' | 'old' }[]; decision?: 'approve' | 'request-changes' | 'merge' }) => {
  const pr = w.repos.get(slug)?.prs.find((x) => x.id === pr_id);
  if (!pr) throw new Error(`no PR ${pr_id}`);
  for (const c of a.comments ?? []) {
    pr.comments.push({ id: pr.comments.length + 1000, user: { account_id }, inline: { path: c.path, to: c.side === 'old' ? null : c.line, from: c.side === 'old' ? c.line : null } });
  }
  if (a.decision === 'merge') pr.state = 'MERGED';
  else if (a.decision) {
    let me = pr.participants.find((p) => p.user.account_id === account_id);
    if (!me) {
      me = { user: { account_id, uuid: `{${account_id}}` }, role: 'PARTICIPANT', approved: false, state: null };
      pr.participants.push(me);
    }
    me.approved = a.decision === 'approve';
    me.state = a.decision === 'approve' ? 'approved' : 'changes_requested';
  }
};

export const memory_store = (): kv & { data: Map<string, unknown> } => {
  const data = new Map<string, unknown>();
  return {
    data,
    get: async <t>(k: string) => (data.has(k) ? (structuredClone(data.get(k)) as t) : undefined),
    set: async (k, v) => {
      data.set(k, structuredClone(v));
    },
    del: async (k) => {
      data.delete(k);
    },
  };
};
