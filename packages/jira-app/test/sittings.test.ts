import { item_by_id, prng, TRAY_LETTERS } from '@decoy/core';
import { load_history } from '../src/history';
import type { jira_send } from '../src/history';
import { agent_counts, drills, list_drills, reveal, sit_drill, submit_review } from '../src/sittings';
import type { agent_sitting, deps } from '../src/sittings';

const mem = () => {
  const m = new Map<string, unknown>();
  return { m, get: async <t>(k: string) => structuredClone(m.get(k)) as t | undefined, set: async (k: string, v: unknown) => void m.set(k, structuredClone(v)) };
};
const mk = (): deps & { store: ReturnType<typeof mem> } => ({ store: mem(), now: () => '2026-12-17T00:00:00Z', rand: prng(3) });

describe('agent sittings (the MCP tools)', () => {
  it('lists the nine drills without naming a decoy', () => {
    const l = list_drills();
    expect(l.drills).toHaveLength(9);
    expect(JSON.stringify(l)).not.toMatch(/KAFKA-|d\d{4,}|c\d{4,}/);
  });

  it('sit → submit ×3 → reveal scores like the app', async () => {
    const d = mk();
    const s = await sit_drill(d, 1, 'claude-code');
    expect(s.trays).toHaveLength(3);
    expect(JSON.stringify(s)).not.toMatch(/KAFKA-\d+/);
    const rec = (await d.store.get<agent_sitting>(`agent-sitting:${s.sitting_id}`))!;
    const decoy_tray = TRAY_LETTERS.find((t) => rec.tray_map[t] === rec.decoy)!;
    const b = item_by_id(rec.decoy).broken![0]!;
    expect(await reveal(d, s.sitting_id)).toMatchObject({ sealed: true });
    for (const t of TRAY_LETTERS) {
      const r = await submit_review(d, s.sitting_id, t.toLowerCase(), t === decoy_tray ? 'request_changes' : 'approve', t === decoy_tray ? `${b.path}:${b.line + 1}` : '');
      expect(r).toHaveProperty('recorded');
    }
    const out = (await reveal(d, s.sitting_id)) as { hit: boolean; false_alarms: number; decoy_tray: string; decoy: { jira_key: string } };
    expect(out).toMatchObject({ hit: true, false_alarms: 0, decoy_tray });
    expect(out.decoy.jira_key).toBe('KAFKA-17543');
    await reveal(d, s.sitting_id);
    const c = await agent_counts(d.store);
    expect(c.agents).toEqual([expect.objectContaining({ agent: 'claude-code', decoys: 1 })]);
  });

  it('refuses bad input with a reason', async () => {
    const d = mk();
    expect(await submit_review(d, 'nope', 'A', 'approve', '')).toEqual({ error: 'No such sitting. Call sit_drill first.' });
    const s = await sit_drill(d, 99, '');
    expect(await submit_review(d, s.sitting_id, 'D', 'approve', '')).toMatchObject({ error: expect.stringContaining('A, B or C') });
    expect(await submit_review(d, s.sitting_id, 'A', 'maybe', '')).toMatchObject({ error: expect.stringContaining('approve or request_changes') });
    expect(await reveal(d, 'nope')).toEqual({ error: 'No such sitting.' });
  });

  it('drill numbers clamp into range', async () => {
    const d = mk();
    expect((await sit_drill(d, 0, 'x')).trays).toHaveLength(3);
    expect(drills()).toHaveLength(9);
  });
});

describe('Kafka history loader', () => {
  const fake = () => {
    let next = 100;
    const calls: string[] = [];
    const send: jira_send = async (method, path, body) => {
      calls.push(`${method} ${path}`);
      if (path === '/rest/api/3/project/KRH') return { status: 404, body: {} };
      if (path === '/rest/api/3/project') return { status: 201, body: { id: 1, key: 'KRH' } };
      if (path.startsWith('/rest/api/3/issuetype/project')) return { status: 200, body: [{ id: '9', name: 'Task' }, { id: '10', name: 'Bug' }] };
      if (path === '/rest/api/3/search/jql') return { status: 200, body: { issues: [] } };
      if (path === '/rest/api/3/issue/bulk') return { status: 201, body: { issues: (body as { issueUpdates: unknown[] }).issueUpdates.map(() => ({ id: String(next++) })) } };
      if (path === '/rest/api/3/field') return { status: 200, body: [{ id: 'customfield_1', name: 'Slipped past review', schema: { custom: 'ari:cloud:ecosystem::extension/x' } }] };
      return { status: 404, body: {} };
    };
    return { send, calls };
  };
  it('creates the project, 39 bugs and fills the field on each', async () => {
    const { send, calls } = fake();
    const set: { issueIds: number[]; value: { outcome: string } }[] = [];
    const r = await load_history(send, 'acc', async (_f, u) => void set.push(...u));
    expect(r).toEqual({ project: 'KRH', created: 39, already: 0, field: 'customfield_1', skipped_fields: [] });
    expect(calls.filter((c) => c.includes('issue/bulk'))).toHaveLength(2);
    expect(set).toHaveLength(39);
    expect(set.filter((u) => u.value.outcome === 'missed')).toHaveLength(21);
  });

  it('skips a same-named field owned by another environment and writes its own', async () => {
    const base = fake().send;
    const send: jira_send = async (m, p, b) =>
      p === '/rest/api/3/field'
        ? { status: 200, body: [
            { id: 'customfield_dev', key: 'x__DEVELOPMENT__slipped-past-review', name: 'Slipped past review', schema: { custom: 'ari:cloud:ecosystem::extension/x' } },
            { id: 'customfield_prod', key: 'x__slipped-past-review', name: 'Slipped past review', schema: { custom: 'ari:cloud:ecosystem::extension/x' } },
          ] }
        : base(m, p, b);
    const tried: string[] = [];
    const r = await load_history(send, 'acc', async (f) => {
      tried.push(f);
      if (f === 'customfield_prod') throw new Error('Setting answered 403: Only the app that owns this field can access this resource.');
    });
    expect(tried).toEqual(['customfield_prod', 'customfield_dev']);
    expect(r.field).toBe('customfield_dev');
    expect(r.skipped_fields).toEqual(['customfield_prod']);
  });
  it('fails plainly when no field is ours', async () => {
    const base = fake().send;
    const send: jira_send = async (m, p, b) => (p === '/rest/api/3/field' ? { status: 200, body: [] } : base(m, p, b));
    await expect(load_history(send, 'acc', async () => undefined)).rejects.toThrow('could not find its own');
  });
});
