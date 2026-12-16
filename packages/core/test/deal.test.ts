import fc from 'fast-check';
import { bug_position, covers_first_thirds, deal, EMPTY_POSITIONS, hand_for, rotate, start_offsets, tail_is_weak, third_of, unplayed, WEIGHT_AFTER } from '../src/deal';
import type { position_counts } from '../src/deal';

const files = (n: number) => Array.from({ length: n }, (_, i) => `f${String(i).padStart(2, '0')}.java`);
const people = (n: number) => Array.from({ length: n }, (_, i) => `r${i}`);

describe('third_of', () => {
  it.each([
    [1, 3, 'first'], [2, 3, 'middle'], [3, 3, 'last'],
    [1, 1, 'first'], [1, 6, 'first'], [2, 6, 'first'], [3, 6, 'middle'], [4, 6, 'middle'], [5, 6, 'last'], [6, 6, 'last'],
    [1, 2, 'first'], [2, 2, 'last'], [3, 4, 'middle'], [4, 4, 'last'], [2, 4, 'middle'],
    [1, 0, 'first'],
  ] as const)('position %i of %i is %s', (p, n, t) => expect(third_of(p, n)).toBe(t));
});

describe('bug_position', () => {
  it('finds the first file holding a broken line', () => {
    expect(bug_position(['a', 'b', 'c', 'd'], [{ path: 'c' }, { path: 'd' }])).toEqual({ index: 3, of: 4, third: 'middle' });
  });
  it('puts an unmatched bug at the end', () => expect(bug_position(['a', 'b'], [{ path: 'z' }])).toEqual({ index: 2, of: 2, third: 'last' }));
});

describe('rotate', () => {
  it('rotates left', () => expect(rotate([1, 2, 3, 4], 1)).toEqual([2, 3, 4, 1]));
  it('wraps negative offsets', () => expect(rotate([1, 2, 3], -1)).toEqual([3, 1, 2]));
  it('handles empty', () => expect(rotate([], 3)).toEqual([]));
});

describe('start_offsets', () => {
  it('spreads three reviewers over six files', () => expect(start_offsets(6, 3)).toEqual([0, 2, 4]));
  it('one reviewer starts at the top', () => expect(start_offsets(5, 1)).toEqual([0]));
  it('zero reviewers', () => expect(start_offsets(5, 0)).toEqual([]));
  it('no files', () => expect(start_offsets(0, 2)).toEqual([0, 0]));
});

describe('tail_is_weak', () => {
  const p = (f: [number, number], m: [number, number], l: [number, number]): position_counts => ({
    first: { caught: f[0], sat: f[1] }, middle: { caught: m[0], sat: m[1] }, last: { caught: l[0], sat: l[1] },
  });
  it('needs enough decoys first', () => expect(tail_is_weak(p([2, 2], [0, 0], [0, 3]))).toBe(false));
  it('weak tail once there are enough', () => expect(tail_is_weak(p([3, 3], [0, 0], [0, 3]))).toBe(true));
  it('not weak if the tail does as well', () => expect(tail_is_weak(p([2, 3], [0, 0], [2, 3]))).toBe(false));
  it('not weak with no tail decoys', () => expect(tail_is_weak(p([2, 3], [1, 3], [0, 0]))).toBe(false));
  it('first third unsat counts as full rate', () => expect(tail_is_weak(p([0, 0], [3, 3], [1, 3]))).toBe(true));
  it('threshold is six', () => expect(WEIGHT_AFTER).toBe(6));
});

describe('deal', () => {
  it('gives each reviewer a different start', () => {
    const hands = deal(files(6), people(3));
    expect(new Set(hands.map((h) => h.start)).size).toBe(3);
    expect(hands.every((h) => !h.weighted)).toBe(true);
  });
  it('is stable whatever order reviewers come in', () => {
    expect(deal(files(5), ['b', 'a', 'c'])).toEqual(deal(files(5), ['c', 'b', 'a']));
  });
  it('drops duplicate reviewers', () => expect(deal(files(4), ['a', 'a', 'b'])).toHaveLength(2));
  it('reverses the order when the tail is weak', () => {
    const weak: position_counts = { first: { caught: 3, sat: 3 }, middle: { caught: 0, sat: 0 }, last: { caught: 0, sat: 3 } };
    const [h] = deal(files(4), ['a'], weak);
    expect(h?.weighted).toBe(true);
    expect(h?.start).toBe('f03.java');
    expect(h?.start_index).toBe(4);
  });
  it('hand_for finds a reviewer', () => {
    const hands = deal(files(3), ['a', 'b']);
    expect(hand_for(hands, 'b')?.reviewer).toBe('b');
    expect(hand_for(hands, 'z')).toBeUndefined();
  });
  it('empty file list deals empty hands', () => expect(deal([], ['a'])[0]).toMatchObject({ start: '', start_index: 0 }));
  it('default positions are empty', () => expect(deal(files(3), ['a'], EMPTY_POSITIONS)[0]?.weighted).toBe(false));
});

describe('Latin-square coverage', () => {
  const cases: [number, number][] = [];
  for (let r = 3; r <= 8; r++) for (let n = 3; n <= 40; n += 1) cases.push([r, n]);
  // A full cover is possible exactly when r first-thirds hold n files; the deal finds it whenever it exists.
  const first_size = (n: number) => Array.from({ length: n }, (_, i) => third_of(i + 1, n)).filter((t) => t === 'first').length;
  it.each(cases)('%i reviewers, %i files: covered whenever r first-thirds can hold every file', (r, n) => {
    const hands = deal(files(n), people(r));
    expect(covers_first_thirds(files(n), hands)).toBe(r * first_size(n) >= n);
  });
  it('two reviewers cannot cover six files', () => expect(covers_first_thirds(files(6), deal(files(6), people(2)))).toBe(false));
});

describe('unplayed', () => {
  it('lists files without a comment, in diff order', () => expect(unplayed(['a', 'b', 'c'], [{ path: 'b' }])).toEqual(['a', 'c']));
});

describe('properties', () => {
  it('every hand is a permutation of the files', () =>
    fc.assert(fc.property(fc.uniqueArray(fc.string({ minLength: 1 }), { maxLength: 30 }), fc.uniqueArray(fc.string({ minLength: 1 }), { minLength: 1, maxLength: 8 }), (fs, rs) =>
      deal(fs, rs).every((h) => h.order.length === fs.length && [...h.order].sort().join('\u0000') === [...fs].sort().join('\u0000'))), { numRuns: 1000 }));
  it('a deal is deterministic', () =>
    fc.assert(fc.property(fc.uniqueArray(fc.string(), { maxLength: 20 }), fc.array(fc.string(), { maxLength: 6 }), (fs, rs) =>
      JSON.stringify(deal(fs, rs)) === JSON.stringify(deal(fs, [...rs].reverse()))), { numRuns: 1000 }));
});
