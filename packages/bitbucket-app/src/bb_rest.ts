// Bitbucket REST, reduced to the calls Decoy makes. `send` is injected so the adapters are testable without Forge.

export type bb_response = { readonly status: number; readonly body: unknown; readonly text: string };

export type send_fn = (method: string, path: string, body?: string, content_type?: string) => Promise<bb_response>;

export class bb_error extends Error {
  constructor(readonly status: number, readonly where: string, readonly detail: string) {
    super(`Bitbucket ${where} answered ${status}: ${detail.slice(0, 300)}`);
  }
}

const enc = encodeURIComponent;

const ok = (r: bb_response, where: string, accept: readonly number[] = [200, 201, 204]): bb_response => {
  if (!accept.includes(r.status)) throw new bb_error(r.status, where, r.text);
  return r;
};

export type bb_participant = {
  readonly user?: { readonly account_id?: string; readonly uuid?: string; readonly display_name?: string };
  readonly role?: string;
  readonly approved?: boolean;
  readonly state?: string | null;
};

export type bb_pr = {
  readonly id: number;
  readonly title: string;
  readonly state: string;
  readonly author?: { readonly account_id?: string };
  readonly source?: { readonly branch?: { readonly name?: string } };
  readonly destination?: { readonly branch?: { readonly name?: string }; readonly repository?: { readonly uuid?: string; readonly full_name?: string } };
  readonly participants?: readonly bb_participant[];
  readonly links?: { readonly html?: { readonly href?: string } };
};

export type bb_comment = {
  readonly id: number;
  readonly user?: { readonly account_id?: string };
  readonly inline?: { readonly path?: string; readonly to?: number | null; readonly from?: number | null; readonly outdated?: boolean };
  readonly deleted?: boolean;
  readonly parent?: { readonly id: number };
};

export type bb_diffstat = { readonly new?: { readonly path?: string } | null; readonly old?: { readonly path?: string } | null; readonly lines_added?: number; readonly lines_removed?: number };

const values = <t>(r: bb_response): t[] => ((r.body as { values?: t[] }).values ?? []);

export const bb_api = (send: send_fn) => {
  const repo_path = (ws: string, repo: string) => `/2.0/repositories/${enc(ws)}/${enc(repo)}`;

  const paged = async <t>(path: string, where: string, limit = 10): Promise<t[]> => {
    const out: t[] = [];
    let next: string | undefined = path;
    for (let i = 0; i < limit && next; i++) {
      const r = ok(await send('GET', next), where);
      out.push(...values<t>(r));
      const n = (r.body as { next?: string }).next;
      next = n ? n.replace(/^https:\/\/api\.bitbucket\.org/, '') : undefined;
    }
    return out;
  };

  return {
    workspace: async (ws: string) => ok(await send('GET', `/2.0/workspaces/${enc(ws)}`), 'workspace').body as { slug: string; uuid: string; name: string },

    get_repo: async (ws: string, repo: string) => {
      const r = await send('GET', repo_path(ws, repo));
      if (r.status === 404) return null;
      return ok(r, 'repository').body as { uuid: string; slug: string; mainbranch?: { name?: string }; links?: { html?: { href?: string } } };
    },

    create_repo: async (ws: string, repo: string, description: string) =>
      ok(await send('POST', repo_path(ws, repo), JSON.stringify({ scm: 'git', is_private: true, description }), 'application/json'), 'create repository')
        .body as { uuid: string; slug: string; links?: { html?: { href?: string } } },

    /** One commit through /src. `files` maps path to content; `deleted` lists paths to remove. */
    commit: async (ws: string, repo: string, c: { branch: string; parent?: string; message: string; files: Readonly<Record<string, string>>; deleted?: readonly string[] }) => {
      const form = new URLSearchParams();
      form.append('message', c.message);
      form.append('branch', c.branch);
      if (c.parent) form.append('parents', c.parent);
      for (const [p, text] of Object.entries(c.files)) form.append(p, text);
      for (const p of c.deleted ?? []) form.append('files', p);
      ok(await send('POST', `${repo_path(ws, repo)}/src`, form.toString(), 'application/x-www-form-urlencoded'), 'commit');
    },

    branch_head: async (ws: string, repo: string, branch: string): Promise<string | null> => {
      const r = await send('GET', `${repo_path(ws, repo)}/refs/branches/${enc(branch)}`);
      if (r.status === 404) return null;
      return (ok(r, 'branch').body as { target: { hash: string } }).target.hash;
    },

    create_branch: async (ws: string, repo: string, name: string, hash: string) => {
      ok(await send('POST', `${repo_path(ws, repo)}/refs/branches`, JSON.stringify({ name, target: { hash } }), 'application/json'), 'create branch');
    },

    delete_branch: async (ws: string, repo: string, branch: string) => {
      ok(await send('DELETE', `${repo_path(ws, repo)}/refs/branches/${enc(branch)}`), 'delete branch', [204, 404]);
    },

    open_pr: async (ws: string, repo: string, p: { title: string; description: string; source: string; destination: string; reviewer_uuids: readonly string[] }) =>
      ok(
        await send(
          'POST',
          `${repo_path(ws, repo)}/pullrequests`,
          JSON.stringify({
            title: p.title,
            description: p.description,
            source: { branch: { name: p.source } },
            destination: { branch: { name: p.destination } },
            reviewers: p.reviewer_uuids.map((uuid) => ({ uuid })),
            close_source_branch: false,
          }),
          'application/json',
        ),
        'open pull request',
      ).body as bb_pr,

    get_pr: async (ws: string, repo: string, id: number) => ok(await send('GET', `${repo_path(ws, repo)}/pullrequests/${id}`), 'pull request').body as bb_pr,

    decline_pr: async (ws: string, repo: string, id: number) => {
      ok(await send('POST', `${repo_path(ws, repo)}/pullrequests/${id}/decline`), 'decline', [200, 400, 404, 409]);
    },

    comments: (ws: string, repo: string, id: number) => paged<bb_comment>(`${repo_path(ws, repo)}/pullrequests/${id}/comments?pagelen=100`, 'comments'),

    diffstat: (ws: string, repo: string, id: number) => paged<bb_diffstat>(`${repo_path(ws, repo)}/pullrequests/${id}/diffstat?pagelen=100`, 'diffstat'),

    member_ids: async (ws: string): Promise<string[]> =>
      (await paged<{ user?: { account_id?: string; type?: string } }>(`/2.0/workspaces/${enc(ws)}/members?pagelen=100`, 'members'))
        .filter((m) => m.user?.type !== 'app_user')
        .flatMap((m) => (m.user?.account_id ? [m.user.account_id] : [])),

    user_uuid: async (account_id: string): Promise<string | null> => {
      const r = await send('GET', `/2.0/users/${enc(account_id)}`);
      if (r.status !== 200) return null;
      return (r.body as { uuid?: string }).uuid ?? null;
    },
  };
};

export type bb = ReturnType<typeof bb_api>;
