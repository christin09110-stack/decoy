import fc from 'fast-check';
import { assign_trays, batch_order, branch_names, QUEUE_BASE, slug_of, days_between, ERA_DAYS, hash32, LIBRARY_SEED, make_token, next_batch, prng, shuffle, tray_of } from '../src/batch';
import { DRILL_SET } from '../src/library';

const { batches, items } = DRILL_SET;

describe('prng and hash32', () => {
  it('is deterministic per seed', () => {
    const a = prng(7); const b = prng(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('stays in [0, 1)', () => fc.assert(fc.property(fc.integer(), (s) => { const r = prng(s); return Array.from({ length: 20 }, r).every((x) => x >= 0 && x < 1); }), { numRuns: 500 }));
  it('hashes strings stably', () => {
    expect(hash32('abc')).toBe(hash32('abc'));
    expect(hash32('abc')).not.toBe(hash32('abd'));
    expect(hash32('')).toBe(0x811c9dc5);
  });
});

describe('shuffle', () => {
  it('is a permutation', () => fc.assert(fc.property(fc.array(fc.integer()), fc.integer(), (xs, s) => [...shuffle(xs, s)].sort().join() === [...xs].sort().join()), { numRuns: 1000 }));
  it('does not touch its input', () => { const xs = [1, 2, 3]; shuffle(xs, 1); expect(xs).toEqual([1, 2, 3]); });
});

describe('batch_order', () => {
  it('starts with the smallest decoy (the frozen rule\'s pick: KAFKA-17543, 20 lines)', () => {
    expect(batch_order(batches, items)[0]?.decoy).toBe('d17192');
  });
  it('contains every batch once', () => {
    const o = batch_order(batches, items);
    expect(o.map((b) => b.decoy).sort()).toEqual(batches.map((b) => b.decoy).sort());
  });
  it('is the same every time', () => expect(batch_order(batches, items, LIBRARY_SEED)).toEqual(batch_order([...batches].reverse(), items, LIBRARY_SEED)));
  it('breaks size ties by decoy id', () => {
    expect(batch_order([{ decoy: 'zz', controls: [] }, { decoy: 'yy', controls: [] }], items)[0]?.decoy).toBe('yy');
  });
  it('empty library', () => expect(batch_order([], items)).toEqual([]));
  it('an unknown decoy sorts last', () => {
    expect(batch_order([{ decoy: 'zz', controls: ['a', 'b'] }, ...batches], items)[0]?.decoy).toBe('d17192');
  });
});

describe('next_batch', () => {
  it('deals the first batch to a newcomer', () => expect(next_batch(batches, items, [])?.decoy).toBe('d17192'));
  it('skips batches already sat', () => {
    const seen: string[] = [];
    for (let i = 0; i < batches.length; i++) {
      const b = next_batch(batches, items, seen);
      expect(seen).not.toContain(b?.decoy);
      seen.push(b?.decoy as string);
    }
    expect(new Set(seen).size).toBe(batches.length);
  });
  it('starts over after the whole library', () => expect(next_batch(batches, items, batches.map((b) => b.decoy))?.decoy).toBe('d17192'));
});

describe('assign_trays', () => {
  const b = batches[0]!;
  it('puts the decoy and both controls in A, B, C', () => {
    const m = assign_trays(b, 'abc123');
    expect([m.A, m.B, m.C].sort()).toEqual([b.decoy, ...b.controls].sort());
  });
  it('the same token gives the same map', () => expect(assign_trays(b, 'tok')).toEqual(assign_trays(b, 'tok')));
  it('the decoy lands in each tray for some token (no fixed position)', () => {
    const seen = new Set(Array.from({ length: 60 }, (_, i) => tray_of(assign_trays(b, `t${i}`), b.decoy)));
    expect(seen).toEqual(new Set(['A', 'B', 'C']));
  });
  it('tray_of an unknown id', () => expect(tray_of(assign_trays(b, 'x'), 'nope')).toBeUndefined());
});

describe('tokens and branches', () => {
  it('makes tokens from the safe alphabet', () => expect(make_token(prng(1))).toMatch(/^[a-z2-9]{6}$/));
  it('length is configurable', () => expect(make_token(prng(1), 4)).toHaveLength(4));
  it('queue drills get ordinary-looking branch names', () => {
    expect(branch_names('k7q2xm', 'B', 'queue', 'Fix: the HOST_PORT pattern, again!')).toEqual({ head: 'fix-the-host-port-pattern-k7q2xmb', base: 'trunk-k7q2xmb' });
    expect(QUEUE_BASE.test('trunk-k7q2xmb')).toBe(true);
    expect(slug_of('!!!')).toBe('change');
  });
  it('names branches so every tray looks the same', () => {
    expect(branch_names('k7q2xm', 'B')).toEqual({ head: 'drill/k7q2xm-b', base: 'drill/base-k7q2xm-b' });
  });
});

describe('days_between', () => {
  it('counts whole days either way round', () => {
    expect(days_between('2024-01-01T00:00:00Z', '2024-01-11T00:00:00Z')).toBe(10);
    expect(days_between('2024-01-11T00:00:00Z', '2024-01-01T00:00:00Z')).toBe(10);
  });
  it('era is six months', () => expect(ERA_DAYS).toBe(183));
});
