import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { brotliCompressSync } from 'zlib';
import { source_lines } from '../src/guards';
import { change_link, fix_link, issue_link } from '../src/source';
import { DRILL_SET, snapshot_of } from '../src/library';
import { decode_br64, extras_of, primary_of, lazy_snapshots, LIBRARIES, library_choices, library_of, make_library, PRIMARY, PRIMARY_ID } from '../src/libraries';
import type { drill_set } from '../src/types';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const lang = library_of('commons-lang');

describe('the libraries in the default build', () => {
  it('Kafka first and primary, then Apache Commons Lang', () => {
    expect(LIBRARIES.map((l) => l.id)).toEqual(['kafka', 'commons-lang']);
    expect(PRIMARY_ID).toBe('kafka');
    expect(PRIMARY.set).toBe(DRILL_SET);
    expect(PRIMARY.snapshot).toBe(snapshot_of);
  });

  it('the drill page offers "Apache Kafka · 9 drills" and "Apache Commons Lang · 27 drills"', () => {
    expect(library_choices().map((c) => `${c.name} · ${c.drills} drills`)).toEqual(['Apache Kafka · 9 drills', 'Apache Commons Lang · 27 drills']);
    expect(library_choices().map((c) => c.decoys)).toEqual([11, 27]);
    expect(library_choices()[0]!.source).toEqual({ kafka: true, name: 'Apache Kafka', sandbox: 'kafka-sandbox' });
    expect(library_choices()[1]!.source).toEqual({ kafka: false, name: 'Apache Commons Lang', sandbox: 'commons-lang-sandbox' });
  });

  it('no id, or an unknown one, is the primary library', () => {
    expect(library_of(undefined)).toBe(PRIMARY);
    expect(library_of('nope')).toBe(PRIMARY);
    expect(library_of('kafka')).toBe(PRIMARY);
    expect(lang.id).toBe('commons-lang');
  });

  it("Kafka's numbering is the order the app always dealt in", () => {
    expect(PRIMARY.order[0]!.decoy).toBe('d17192');
    expect(PRIMARY.order[6]!.decoy).toBe('d10921');
    expect(PRIMARY.agent('KAFKA-15429')).toEqual({ caught: 0, runs: 3 });
  });
});

describe('Apache Commons Lang', () => {
  it('27 drills, each a decoy and two controls, no item id shared with Kafka', () => {
    expect(lang.order).toHaveLength(27);
    for (const b of lang.order) expect(b.controls).toHaveLength(2);
    const kafka = new Set(DRILL_SET.items.map((i) => i.item_id));
    for (const i of lang.set.items) expect(kafka.has(i.item_id)).toBe(false);
  });

  it('every snapshot matches MANIFEST.txt (hashes of git show)', () => {
    const lines = readFileSync(join(__dirname, '..', 'libraries', 'commons-lang', 'MANIFEST.txt'), 'utf8').trim().split('\n');
    expect(lines.length).toBeGreaterThan(200);
    for (const line of lines) {
      const [id, side, path, want] = line.split('\t') as [string, 'base' | 'head', string, string];
      const txt = lang.snapshot(id)[side][path];
      expect(`${id} ${path} ${txt === null || txt === undefined ? 'deleted' : sha(txt)}`).toBe(`${id} ${path} ${want}`);
    }
  });

  it('every drill change is under 150 lines of non-test source and its snapshot holds every file', () => {
    for (const b of lang.order) {
      for (const id of [b.decoy, ...b.controls]) {
        const item = lang.item(id);
        expect(source_lines(item)).toBeLessThanOrEqual(150);
        const s = lang.snapshot(id);
        for (const f of item.files) {
          if (f.status !== 'A') expect(typeof s.base[f.path]).toBe('string');
          if (f.status !== 'D') expect(typeof s.head[f.path]).toBe('string');
        }
      }
    }
  });

  it('links go to Apache Jira and the apache/commons-lang repository', () => {
    const d = lang.item(lang.order[0]!.decoy);
    expect(issue_link(lang.source, d.key)).toBe(`https://issues.apache.org/jira/browse/${d.key}`);
    expect(d.key).toMatch(/^LANG-\d+$/);
    expect(change_link(lang.source, d)).toMatch(/^https:\/\/github\.com\/apache\/commons-lang\/(commit\/[0-9a-f]{40}|pull\/\d+)$/);
    expect(fix_link(lang.source, d.fix!)).toMatch(/^https:\/\/github\.com\/apache\/commons-lang\//);
    expect(lang.source.notice).toContain('Apache Commons Lang');
    expect(lang.agent(d.key)).toBeNull();
  });

  it('carries no review record: the result leaves that row out', () => {
    for (const i of lang.set.items) expect(i.kafka_review).toBeUndefined();
  });
});

describe('library helpers', () => {
  const tiny: drill_set = { source: '', kafka_head: '', rule: '', items: [], batches: [] };
  it('an unknown item throws', () => expect(() => make_library('x', tiny, () => ({ base: {}, head: {} })).item('nope')).toThrow('no library item nope'));
  it('agent rows only where the library has them', () => {
    const l = make_library('x', tiny, () => ({ base: {}, head: {} }), { K: { caught: 1, runs: 3 } });
    expect(l.agent(undefined)).toBeNull();
    expect(l.agent('other')).toBeNull();
    expect(l.agent('K')).toEqual({ caught: 1, runs: 3 });
  });
  it('snapshots decode once, on first use', () => {
    let loads = 0;
    const get = lazy_snapshots(() => {
      loads++;
      return { a: { base: {}, head: { 'x.java': 'y' } } };
    });
    expect(loads).toBe(0);
    expect(get('a').head['x.java']).toBe('y');
    expect(get('a').head['x.java']).toBe('y');
    expect(loads).toBe(1);
    expect(() => get('b')).toThrow('no snapshot for b');
  });
  it('brotli + base64 round trip', () => {
    const v = { a: { base: { p: 'q' }, head: { p: null } } };
    expect(decode_br64(brotliCompressSync(Buffer.from(JSON.stringify(v))).toString('base64'))).toEqual(v);
  });
  it('a team build names its primary library "team" and has no agent rows', () => {
    const team = primary_of({ ...tiny, library: { kind: 'team', name: 'demo' } }, { kind: 'team', name: 'demo', sandbox_repo: 'demo-drills', issue_url: null, pr_url: null, commit_url: null }, () => ({ base: {}, head: {} }));
    expect(team.id).toBe('team');
    expect(team.agent('KAFKA-15429')).toBeNull();
    expect(team.view).toEqual({ kafka: false, name: 'demo', sandbox: 'demo-drills' });
  });
  it('extras the build does not know are skipped', () => {
    const made = extras_of(['nope', 'mine'], { mine: () => PRIMARY });
    expect(made).toEqual([PRIMARY]);
    expect(extras_of([])).toEqual([]);
  });
});
