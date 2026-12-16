import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { days_between, ERA_DAYS } from '../src/batch';
import { DRILL_SET, file_order, item_by_id, snapshot_of } from '../src/library';

const manifest = readFileSync(join(__dirname, '..', 'library', 'MANIFEST.txt'), 'utf8').trim().split('\n').map((l) => l.split('\t'));
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

describe('drill set shape', () => {
  it('holds the 11 frozen-rule decoys and 19 controls', () => {
    expect(DRILL_SET.items.filter((i) => i.kind === 'decoy')).toHaveLength(11);
    expect(DRILL_SET.items.filter((i) => i.kind === 'control')).toHaveLength(19);
  });
  it('has 9 full batches (one decoy, two controls)', () => {
    expect(DRILL_SET.batches).toHaveLength(9);
    for (const b of DRILL_SET.batches) expect(b.controls).toHaveLength(2);
  });
  it('item_by_id throws on an unknown id', () => expect(() => item_by_id('nope')).toThrow('no library item'));
  it('snapshot_of throws on an unknown id', () => expect(() => snapshot_of('nope')).toThrow('no snapshot'));
});

describe('snapshot integrity (hashes match the manifest written from git show)', () => {
  it.each(manifest.map((m) => [m[0], m[1], m[2], m[3]] as [string, string, string, string]))('%s %s %s', (id, side, path, want) => {
    const s = snapshot_of(id);
    const txt = side === 'base' ? s.base[path] : s.head[path];
    expect(txt === null || txt === undefined ? 'deleted' : sha(txt)).toBe(want);
  });
});

describe.each(DRILL_SET.items.map((i) => [i.item_id, i] as const))('%s', (id, item) => {
  it('titles carry no Jira key or PR number', () => {
    expect(item.title).not.toMatch(/KAFKA-\d+|#\d{3,}/i);
    expect(item.description).not.toMatch(/KAFKA-\d+|#\d{4,}/i);
  });
  it('the snapshot has every file of the diff', () => {
    const s = snapshot_of(id);
    for (const f of item.files) {
      if (f.status !== 'A') expect(typeof s.base[f.path]).toBe('string');
      if (f.status !== 'D') expect(typeof s.head[f.path]).toBe('string');
    }
  });
  it('Kafka Java and Scala files keep the Apache licence header', () => {
    const s = snapshot_of(id);
    for (const [p, txt] of Object.entries(s.head)) {
      if (txt && (p.endsWith('.java') || p.endsWith('.scala'))) expect(txt.slice(0, 1500)).toMatch(/Apache License|Licensed to the Apache Software Foundation/);
    }
  });
  it('files are in path order', () => expect(file_order(item)).toEqual([...file_order(item)].sort()));
});

describe.each(DRILL_SET.items.filter((i) => i.kind === 'decoy').map((i) => [i.item_id, i] as const))('decoy %s', (id, d) => {
  it('each broken line reads the same in the head snapshot', () => {
    const s = snapshot_of(id);
    for (const b of d.broken ?? []) {
      const line = (s.head[b.path] ?? '').split('\n')[b.line - 1] ?? '';
      expect(line.trim()).toBe(b.text.trim());
    }
  });
  it('has a fix, a key and a positive time to fix', () => {
    expect(d.key).toMatch(/^KAFKA-\d+$/);
    expect(d.fix?.diff.length).toBeGreaterThan(0);
    expect(d.days_to_fix).toBeGreaterThan(0);
    expect(Date.parse(d.fix?.date ?? '')).toBeGreaterThan(Date.parse(d.date));
  });
});

describe('controls', () => {
  const controls = DRILL_SET.items.filter((i) => i.kind === 'control');
  it.each(controls.map((c) => [c.item_id, c] as const))('%s pairs with a decoy in the same module', (_, c) => {
    const d = item_by_id(c.pairs_with ?? '');
    expect(d.module).toBe(c.module);
  });
  it.each(controls.map((c) => [c.item_id, c] as const))('%s era flag agrees with the dates', (_, c) => {
    const d = item_by_id(c.pairs_with ?? '');
    expect(days_between(c.date, d.date) <= ERA_DAYS + 1).toBe(Boolean(c.era_matched));
  });
});

import { AGENT_BENCH, kafka_baseline } from '../src/library';

describe('human and agent baselines', () => {
  it("Kafka's reviewers approved all 11 decoys, commented near the bug on 5 and about it on 3", () => {
    expect(kafka_baseline(DRILL_SET.items)).toEqual({ decoys: 11, near: 5, about: 3 });
  });
  it('the benchmark has a per-decoy record for every playable drill', () => {
    for (const b of DRILL_SET.batches) {
      const key = item_by_id(b.decoy).key as string;
      expect(AGENT_BENCH.per_decoy[key]?.runs).toBe(3);
    }
    expect(Object.values(AGENT_BENCH.per_decoy).reduce((n, v) => n + v.caught, 0)).toBe(AGENT_BENCH.hits);
  });
});
