// The default build carries two libraries. A drill from Apache Commons Lang gets its own sandbox repository, its own
// drill numbering, links into Apache Jira and apache/commons-lang, and no Kafka rows on the result; Kafka's drills
// are dealt exactly as before, and a batch stored before there was a choice still reads as Kafka.
import { createHash } from 'crypto';
import { prng, TRAY_LETTERS } from '@decoy/core';
import type { tray_letter } from '@decoy/core';
import { library_of } from '@decoy/core/dist/src/libraries';
import { bb_api } from '../src/bb_rest';
import { DRILL_REPO, load_batch, repo_key, start_sitting, view_of } from '../src/drill';
import type { drill_deps } from '../src/drill';
import { on_fulfilled } from '../src/events';
import { reveal } from '../src/reveal';
import type { open_reveal } from '../src/reveal';
import { keys } from '../src/store';
import type { batch_record, team_record } from '../src/store';
import { act, fake_send, memory_store, new_world } from './fake_bitbucket';

const WS = '{ws-uuid}';
const JUDGE = 'acc-judge';
const LANG_REPO = 'commons-lang-sandbox';
const lang = library_of('commons-lang');

const setup = () => {
  const world = new_world();
  const store = memory_store();
  let clock = Date.parse('2026-12-16T10:00:00Z');
  const d: drill_deps = {
    store,
    bb: bb_api(fake_send(world)),
    now: () => new Date((clock += 1000)).toISOString(),
    rand: prng(5),
    hash_id: async (a) => createHash('sha256').update(`s:${a}`).digest('hex').slice(0, 24),
  };
  return { world, store, d };
};

const sit = async (d: drill_deps, library?: string, drill?: number) => {
  const b = await start_sitting(d, WS, JUDGE, 'practice', drill, library);
  await load_batch(d, b.batch_id, JUDGE);
  return (await d.store.get<batch_record>(keys.batch(b.batch_id))) as batch_record;
};

const decoy_tray = (b: batch_record): tray_letter => TRAY_LETTERS.find((t) => b.tray_map[t] === b.decoy) as tray_letter;

describe('a drill from Apache Commons Lang', () => {
  it('goes into its own commons-lang-sandbox repository, with the Apache notice', async () => {
    const { world, store, d } = setup();
    const b = await sit(d, 'commons-lang');
    expect(b.status).toBe('ready');
    expect(b.library).toBe('commons-lang');
    expect(b.repo_slug).toBe(LANG_REPO);
    expect(world.repos.has(DRILL_REPO)).toBe(false);
    const repo = world.repos.get(LANG_REPO)!;
    expect(repo.prs).toHaveLength(3);
    for (const pr of repo.prs) expect(pr.destination).toMatch(/^drill\/base-[a-z2-9]{6}-[abc]$/);
    const main = repo.files.get(repo.branches.get('main')!)!;
    expect(main['README.md']).toContain('Files from the Apache Commons Lang repository');
    expect(main.NOTICE).toContain('Apache Commons Lang');
    expect(main.NOTICE).toContain('https://github.com/apache/commons-lang');
    expect(await store.get(keys.repo(WS, 'commons-lang'))).toMatchObject({ slug: LANG_REPO });
    expect(await store.get(keys.repo(WS))).toBeUndefined();
    expect(repo_key(WS, lang)).toBe(keys.repo(WS, 'commons-lang'));
  });

  it('each pull request head holds the Lang change byte for byte', async () => {
    const { world, d } = setup();
    const b = await sit(d, 'commons-lang');
    const repo = world.repos.get(LANG_REPO)!;
    for (const t of TRAY_LETTERS) {
      const pr = repo.prs.find((p) => p.id === b.prs[t])!;
      const head = repo.files.get(repo.branches.get(pr.source)!)!;
      const snap = lang.snapshot(b.tray_map[t]);
      for (const [path, text] of Object.entries(snap.head)) if (text !== null) expect(head[path]).toBe(text);
    }
  });

  it('numbers its own drills: drill 27 is the last in its order; past the end is the next one', async () => {
    const { d } = setup();
    expect((await start_sitting(d, WS, JUDGE, 'practice', 27, 'commons-lang')).decoy).toBe(lang.order[26]!.decoy);
    const { d: d2 } = setup();
    expect((await start_sitting(d2, WS, JUDGE, 'practice', 28, 'commons-lang')).decoy).toBe(lang.order[0]!.decoy);
    const { d: d3 } = setup();
    expect((await start_sitting(d3, WS, JUDGE, 'practice', 7, 'commons-lang')).decoy).toBe(lang.order[6]!.decoy);
  });

  it('the drill page words it from the batch: Commons Lang, commons-lang-sandbox', async () => {
    const { d } = setup();
    const b = await sit(d, 'commons-lang');
    const v = view_of(b, 'https://bitbucket.org/ws/commons-lang-sandbox');
    expect(v.library).toBe('commons-lang');
    expect(v.source).toEqual({ kafka: false, name: 'Apache Commons Lang', sandbox: LANG_REPO });
    expect(JSON.stringify(v)).not.toContain(b.decoy);
  });

  it('the result: caught, links to Apache Jira and apache/commons-lang, no Kafka reviewers or agent row', async () => {
    const { world, store, d } = setup();
    const b = await sit(d, 'commons-lang');
    const t = decoy_tray(b);
    const broken = lang.item(b.decoy).broken![0]!;
    for (const x of TRAY_LETTERS) {
      act(world, LANG_REPO, b.prs[x]!, JUDGE, x === t ? { decision: 'request-changes', comments: [{ path: broken.path, line: broken.line }] } : { decision: 'approve' });
    }
    const r = (await reveal(d, b.batch_id, JUDGE)) as open_reveal;
    expect(r.sealed).toBe(false);
    expect(r.trays.find((x) => x.tray === t)!.verdict).toBe('caught');
    expect(r.decoy.library).toBe('commons-lang');
    expect(r.decoy.kafka_review).toBeNull();
    expect(r.decoy.agent).toBeNull();
    expect(r.decoy.key).toMatch(/^LANG-\d+$/);
    expect(r.decoy.key_url).toBe(`https://issues.apache.org/jira/browse/${r.decoy.key}`);
    expect(r.decoy.fix_url).toMatch(/^https:\/\/github\.com\/apache\/commons-lang\/(commit|pull)\//);
    expect(r.decoy.pr_url).toMatch(/^https:\/\/github\.com\/apache\/commons-lang\/(commit|pull)\//);
    expect(JSON.stringify({ ...r, decoy: { ...r.decoy, kafka_review: undefined } })).not.toMatch(/kafka/i);
    const team = (await store.get<team_record>(keys.team(WS)))!;
    expect(team.sittings).toHaveLength(1);
    expect(team.sittings[0]).toMatchObject({ batch_id: b.batch_id, library: 'commons-lang', hit: true });
  });

  it('a merged Lang drill is a miss and its branches go from the Lang repository', async () => {
    const { world, d } = setup();
    const b = await sit(d, 'commons-lang');
    const repo = world.repos.get(LANG_REPO)!;
    const pr = repo.prs.find((p) => p.id === b.prs.A)!;
    expect(await on_fulfilled({ store: d.store, bb: d.bb }, repo.uuid, pr.id)).toBe(true);
    expect(repo.branches.has(pr.source)).toBe(false);
    expect(repo.branches.has(pr.destination)).toBe(false);
  });
});

describe('Kafka alongside', () => {
  it('no library chosen, or an unknown one: Kafka, as before', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    expect(b.library).toBe('kafka');
    expect(b.repo_slug).toBe(DRILL_REPO);
    expect(b.decoy).toBe('d17192');
    expect(world.repos.has(LANG_REPO)).toBe(false);
    const { d: d2 } = setup();
    expect((await start_sitting(d2, WS, JUDGE, 'practice', undefined, 'nope')).decoy).toBe('d17192');
  });

  it('both libraries in one workspace: two repositories, one personal tally across both', async () => {
    const { world, d } = setup();
    const k = await sit(d, 'kafka');
    for (const x of TRAY_LETTERS) act(world, DRILL_REPO, k.prs[x]!, JUDGE, { decision: 'approve' });
    await reveal(d, k.batch_id, JUDGE);
    const l = await sit(d, 'commons-lang');
    for (const x of TRAY_LETTERS) act(world, LANG_REPO, l.prs[x]!, JUDGE, { decision: 'approve' });
    const r = (await reveal(d, l.batch_id, JUDGE)) as open_reveal;
    expect(world.repos.get(DRILL_REPO)!.prs).toHaveLength(3);
    expect(world.repos.get(LANG_REPO)!.prs).toHaveLength(3);
    expect(r.you.sittings).toBe(2);
    expect(r.you.hits.label).toBe('0 of 2');
  });

  it('a batch stored before there was a choice (no library field) still reveals as Kafka', async () => {
    const { world, store, d } = setup();
    const b = await sit(d);
    const { library: _drop, ...old } = b;
    void _drop;
    await store.set(keys.batch(b.batch_id), old);
    for (const x of TRAY_LETTERS) act(world, DRILL_REPO, b.prs[x]!, JUDGE, { decision: 'approve' });
    const r = (await reveal(d, b.batch_id, JUDGE)) as open_reveal;
    expect(r.decoy.key).toBe('KAFKA-17543');
    expect(r.decoy.kafka_review).not.toBeNull();
    expect(r.decoy.agent).toEqual({ caught: 2, runs: 3 });
    expect(r.decoy.key_url).toBe('https://issues.apache.org/jira/browse/KAFKA-17543');
  });
});
