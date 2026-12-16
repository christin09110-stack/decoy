// The app on a library built by `pnpm decoy-library` instead of Kafka's: the same flow, no Kafka wording anywhere a
// reviewer looks (sandbox repository, README, reveal, the room's copy). The library is the core test fixture,
// swapped in where the Forge bundle loads it (core/dist/library), exactly what DECOY_LIBRARY=<dir> pnpm build does.
import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { copy, KAFKA_VIEW, source_or_kafka } from '../ui/src/lib/source';

const FIXTURE = join(__dirname, '..', '..', 'core', 'test', 'fixtures', 'team-library');
const DIST_LIB = join(dirname(require.resolve('@decoy/core')), '..', 'library');
const WS = '{ws-uuid}';
const JUDGE = 'acc-judge';

type mods = {
  core: typeof import('@decoy/core');
  drill: typeof import('../src/drill');
  reveal: typeof import('../src/reveal');
  headline: typeof import('../src/headline');
  bb: typeof import('../src/bb_rest');
  fake: typeof import('./fake_bitbucket');
  store: typeof import('../src/store');
};

const with_team_library = (): mods => {
  let m: mods | undefined;
  jest.isolateModules(() => {
    jest.doMock(join(DIST_LIB, 'drill_set.json'), () => JSON.parse(readFileSync(join(FIXTURE, 'drill_set.json'), 'utf8')));
    jest.doMock(join(DIST_LIB, 'snapshots.b64.js'), () => ({ snapshots_b64: (readFileSync(join(FIXTURE, 'snapshots.b64.ts'), 'utf8').match(/'([^']*)'/) as RegExpMatchArray)[1] }));
    m = {
      core: require('@decoy/core'),
      drill: require('../src/drill'),
      reveal: require('../src/reveal'),
      headline: require('../src/headline'),
      bb: require('../src/bb_rest'),
      fake: require('./fake_bitbucket'),
      store: require('../src/store'),
    };
  });
  return m as mods;
};

describe('a drill from a team library', () => {
  const m = with_team_library();
  const world = m.fake.new_world();
  const store = m.fake.memory_store();
  let clock = Date.parse('2026-12-16T10:00:00Z');
  const d = {
    store,
    bb: m.bb.bb_api(m.fake.fake_send(world)),
    now: () => new Date((clock += 1000)).toISOString(),
    rand: m.core.prng(3),
    hash_id: async (a: string) => createHash('sha256').update(`s:${a}`).digest('hex').slice(0, 24),
  };

  it('the room says whose changes these are', () => {
    expect(m.headline.HEADLINE.source).toEqual({ kafka: false, name: 'demo-service', sandbox: 'demo-service-drills' });
  });

  it('deals, reveals and scores with no Kafka wording', async () => {
    const started = await m.drill.start_sitting(d, WS, JUDGE);
    await m.drill.load_batch(d, started.batch_id, JUDGE);
    const b = (await store.get<import('../src/store').batch_record>(m.store.keys.batch(started.batch_id)))!;
    expect(b.status).toBe('ready');
    expect(m.drill.DRILL_REPO).toBe('demo-service-drills');
    const repo = world.repos.get('demo-service-drills')!;
    const main = repo.files.get(repo.branches.get('main')!)!;
    expect(main['README.md']).toContain('Files from the demo-service repository');
    expect(JSON.stringify(main)).not.toMatch(/kafka|apache/i);

    const decoy_tray = m.core.TRAY_LETTERS.find((t) => b.tray_map[t] === b.decoy)!;
    for (const t of m.core.TRAY_LETTERS) {
      m.fake.act(world, 'demo-service-drills', b.prs[t]!, JUDGE, t === decoy_tray ? { decision: 'request-changes', comments: [{ path: 'lib/src/main/java/demo/MathUtil.java', line: 21 }] } : { decision: 'approve' });
    }
    const r = (await m.reveal.reveal(d, b.batch_id, JUDGE)) as import('../src/reveal').open_reveal;
    expect(r.sealed).toBe(false);
    expect(r.trays.find((t) => t.tray === decoy_tray)!.verdict).toBe('caught');
    expect(r.decoy.kafka_review).toBeNull();
    expect(r.decoy.agent).toBeNull();
    expect(r.decoy.key).toBe('DEMO-7');
    expect(r.decoy.key_url).toBe('https://jira.example.com/browse/DEMO-7');
    expect(r.decoy.pr_url).toBeNull();
    expect(r.decoy.fix_url).toBeNull();
    // every value; kafka_review is the schema's field name, and it is null here
    expect(JSON.stringify({ ...r, decoy: { ...r.decoy, kafka_review: undefined } })).not.toMatch(/kafka/i);
  });

  it('the room copy is neutral for a team library and unchanged for Kafka', () => {
    const team = copy(source_or_kafka(m.headline.HEADLINE.source));
    for (const s of Object.values(team)) expect(s).not.toMatch(/kafka|apache/i);
    expect(team.lead).toBe('Review three short pull requests from demo-service. One of them later needed a bug fix.');
    const k = copy(source_or_kafka(undefined));
    expect(k).toEqual(copy(KAFKA_VIEW));
    expect(k.creating).toBe('Creating the kafka-sandbox repository…');
    expect(k.try_it).toBe('Review three short pull requests from Apache Kafka, one of which later needed a bug fix. Decoy creates a private kafka-sandbox repository for them.');
    expect(k.lead).toBe('Review three short pull requests from Apache Kafka. One of them later needed a bug fix.');
    expect(k.history).toBe("Each drill is three real changes from Apache Kafka's history.");
  });
});
