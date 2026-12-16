// A library built by `pnpm decoy-library` (fixture: data-pipeline/scripts/test_repo_library.py --write-fixture)
// loads through the same code as Kafka's, and the DECOY_LIBRARY build step checks and installs it.
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const FIXTURE = join(__dirname, 'fixtures', 'team-library');
const fixture_json = () => JSON.parse(readFileSync(join(FIXTURE, 'drill_set.json'), 'utf8'));
const fixture_b64 = () => (readFileSync(join(FIXTURE, 'snapshots.b64.ts'), 'utf8').match(/'([^']*)'/) as RegExpMatchArray)[1];
// eslint-disable-next-line @typescript-eslint/no-var-requires
const use_library = require('../scripts/use_library.js') as {
  read_library: (dir: string) => { json: string; b64: string; ds: { batches: unknown[]; library?: { name: string } } };
  install: (lib: unknown, dist: string) => void;
  find_dir: (given: string) => string;
};

// The mocks stay registered for this file: snapshot_of requires the snapshots lazily, on first use.
const load_team_library = () => {
  let lib: typeof import('../src/library') | undefined;
  jest.isolateModules(() => {
    jest.doMock('../library/drill_set.json', () => fixture_json());
    jest.doMock('../library/snapshots.b64', () => ({ snapshots_b64: fixture_b64() }));
    lib = require('../src/library');
  });
  return lib as typeof import('../src/library');
};

describe('a team library', () => {
  const lib = load_team_library();

  it('loads as a team source with no Kafka wording', () => {
    expect(lib.LIBRARY_SOURCE.kind).toBe('team');
    expect(lib.SOURCE_VIEW).toEqual({ kafka: false, name: 'demo-service', sandbox: 'demo-service-drills' });
    // every value; the schema's own field name kafka_head (the head commit) is not wording
    expect(JSON.stringify({ ...lib.DRILL_SET, kafka_head: undefined })).not.toMatch(/kafka/i);
  });

  it('has one playable drill whose items and snapshots resolve', () => {
    expect(lib.DRILL_SET.batches).toHaveLength(1);
    const b = lib.DRILL_SET.batches[0]!;
    for (const id of [b.decoy, ...b.controls]) {
      const item = lib.item_by_id(id);
      const snap = lib.snapshot_of(id);
      for (const f of item.files) if (f.status !== 'D') expect(typeof snap.head[f.path]).toBe('string');
    }
    const decoy = lib.item_by_id(b.decoy);
    expect(decoy.kind).toBe('decoy');
    expect(decoy.kafka_review).toBeUndefined();
    expect(decoy.broken).toEqual([{ path: 'lib/src/main/java/demo/MathUtil.java', line: 21, text: 'return min;' }]);
    expect(lib.snapshot_of(b.decoy).head['lib/src/main/java/demo/MathUtil.java']!.split('\n')[20]!.trim()).toBe('return min;');
  });

  it('kafka_baseline counts nothing for a library without review records', () => {
    expect(lib.kafka_baseline(lib.DRILL_SET.items)).toEqual({ decoys: 1, near: 0, about: 0 });
  });
});

describe('the DECOY_LIBRARY build step', () => {
  it('checks a library and installs it where the bundles load it from', () => {
    const lib = use_library.read_library(FIXTURE);
    expect(lib.ds.library?.name).toBe('demo-service');
    const dist = mkdtempSync(join(tmpdir(), 'decoy-dist-'));
    use_library.install(lib, dist);
    expect(readFileSync(join(dist, 'drill_set.json'), 'utf8')).toBe(readFileSync(join(FIXTURE, 'drill_set.json'), 'utf8'));
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    expect(require(join(dist, 'snapshots.b64.js')).snapshots_b64).toBe(fixture_b64());
  });

  it('accepts Kafka’s own library too', () => {
    expect(use_library.read_library(join(__dirname, '..', 'library')).ds.batches).toHaveLength(9);
  });

  it('refuses a directory that is not a library, or whose files do not match the manifest', () => {
    const empty = mkdtempSync(join(tmpdir(), 'decoy-empty-'));
    expect(() => use_library.read_library(empty)).toThrow('has no drill_set.json');
    const bad = mkdtempSync(join(tmpdir(), 'decoy-bad-'));
    for (const f of ['drill_set.json', 'snapshots.b64.ts']) copyFileSync(join(FIXTURE, f), join(bad, f));
    writeFileSync(join(bad, 'MANIFEST.txt'), readFileSync(join(FIXTURE, 'MANIFEST.txt'), 'utf8').replace(/\t[0-9a-f]{64}\n/, '\t' + '0'.repeat(64) + '\n'));
    expect(() => use_library.read_library(bad)).toThrow('MANIFEST mismatch');
    writeFileSync(join(bad, 'drill_set.json'), JSON.stringify({ items: [], batches: [] }));
    expect(() => use_library.read_library(bad)).toThrow('no playable drills');
  });

  it('finds a relative directory from the repository root', () => {
    expect(use_library.find_dir('packages/core/test/fixtures/team-library')).toBe(FIXTURE);
  });
});
