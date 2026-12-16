// Agents sitting drills from a team library (DECOY_LIBRARY build): instructions and reveal name the team's
// repository and links, never Kafka. The library is the core test fixture, swapped in at core/dist/library.
import { readFileSync } from 'fs';
import { dirname, join } from 'path';

const FIXTURE = join(__dirname, '..', '..', 'core', 'test', 'fixtures', 'team-library');
const DIST_LIB = join(dirname(require.resolve('@decoy/core')), '..', 'library');

const load = () => {
  let m: { core: typeof import('@decoy/core'); s: typeof import('../src/sittings') } | undefined;
  jest.isolateModules(() => {
    jest.doMock(join(DIST_LIB, 'drill_set.json'), () => JSON.parse(readFileSync(join(FIXTURE, 'drill_set.json'), 'utf8')));
    jest.doMock(join(DIST_LIB, 'snapshots.b64.js'), () => ({ snapshots_b64: (readFileSync(join(FIXTURE, 'snapshots.b64.ts'), 'utf8').match(/'([^']*)'/) as RegExpMatchArray)[1] }));
    m = { core: require('@decoy/core'), s: require('../src/sittings') };
  });
  return m!;
};

const mem = () => {
  const m = new Map<string, unknown>();
  return { get: async <t>(k: string) => structuredClone(m.get(k)) as t | undefined, set: async (k: string, v: unknown) => void m.set(k, structuredClone(v)) };
};

describe('agent drills from a team library', () => {
  const { core, s } = load();

  it('the instructions name the team repository', () => {
    const l = s.list_drills();
    expect(l.drills).toHaveLength(1);
    expect(l.how_it_works).toContain('Each drill is three real changes from the demo-service history (trays A, B, C).');
    expect(JSON.stringify(l)).not.toMatch(/kafka|apache/i);
  });

  it('sit, review and reveal, with the team links and no Kafka fields', async () => {
    const d = { store: mem(), now: () => '2026-12-17T00:00:00Z', rand: core.prng(3) };
    const sit = await s.sit_drill(d, 1, 'claude-code');
    const rec = (await d.store.get<import('../src/sittings').agent_sitting>(`agent-sitting:${sit.sitting_id}`))!;
    const decoy_tray = core.TRAY_LETTERS.find((t) => rec.tray_map[t] === rec.decoy)!;
    for (const t of core.TRAY_LETTERS) await s.submit_review(d, sit.sitting_id, t, t === decoy_tray ? 'request_changes' : 'approve', t === decoy_tray ? 'lib/src/main/java/demo/MathUtil.java:21' : '');
    const out = (await s.reveal(d, sit.sitting_id)) as { hit: boolean; decoy: Record<string, unknown> };
    expect(out.hit).toBe(true);
    expect(out.decoy).toMatchObject({ jira_key: 'DEMO-7', jira_url: 'https://jira.example.com/browse/DEMO-7', original_change: null, fix_pr: null });
    expect(out.decoy).not.toHaveProperty('kafka_pr');
    expect(out.decoy).not.toHaveProperty('apache_review');
    expect(JSON.stringify(out)).not.toMatch(/kafka|apache/i);
  });

  it('Kafka wording is kept for the default build', () => {
    expect(s.how_it_works({ ...core.KAFKA_SOURCE })).toMatch(/^Each drill is three real Apache Kafka changes \(trays A, B, C\)\./);
  });
});
