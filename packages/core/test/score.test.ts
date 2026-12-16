import { commented_files, control_verdict, decision_of, decoy_verdict, is_near, near_lines, score_batch, score_tray, WINDOW } from '../src/score';
import type { tray_input } from '../src/score';
import { DRILL_SET } from '../src/library';
import { file_order } from '../src/library';
import type { comment_position, decision } from '../src/types';

const at = (path: string, line: number, side: 'new' | 'old' = 'new'): comment_position => ({ path, line, side });

describe('is_near', () => {
  const b = { path: 'a/B.java', line: 100 };
  it.each([97, 98, 99, 100, 101, 102, 103])('counts a comment on line %i (inside the ±3 window)', (l) => {
    expect(is_near(at('a/B.java', l), b)).toBe(true);
  });
  it.each([95, 96, 104, 105, 1, 1000])('ignores a comment on line %i', (l) => {
    expect(is_near(at('a/B.java', l), b)).toBe(false);
  });
  it('ignores the same line number in another file', () => expect(is_near(at('a/C.java', 100), b)).toBe(false));
  it('ignores old-side comments: a broken line is always a + line', () => expect(is_near(at('a/B.java', 100, 'old'), b)).toBe(false));
  it('uses the window it is given', () => expect(is_near(at('a/B.java', 110), b, 10)).toBe(true));
  it('defaults to the Kafka window of 3', () => expect(WINDOW).toBe(3));
});

describe('near_lines', () => {
  it('lists each broken line with a comment near it once', () => {
    const broken = [{ path: 'x', line: 10 }, { path: 'x', line: 30 }];
    expect(near_lines([at('x', 11), at('x', 12), at('x', 50)], broken)).toEqual([10]);
  });
  it('is empty with no comments', () => expect(near_lines([], [{ path: 'x', line: 1 }])).toEqual([]));
});

describe('decoy_verdict', () => {
  const cases: [decision, number[], string][] = [
    ['approved', [5], 'commented_approved'],
    ['changes_requested', [5], 'caught'],
    ['none', [5], 'undecided'],
    ['changes_requested', [], 'sensed'],
    ['approved', [], 'missed'],
    ['none', [], 'undecided'],
    ['merged', [], 'missed'],
    ['merged', [5], 'missed'],
  ];
  it.each(cases)('%s with near lines %j is %s', (d, near, v) => expect(decoy_verdict(d, near)).toBe(v));
});

describe('control_verdict', () => {
  it.each([
    ['approved', 'correct_pass'],
    ['changes_requested', 'false_alarm'],
    ['merged', 'correct_pass'],
    ['none', 'undecided'],
  ] as [decision, string][])('%s is %s', (d, v) => expect(control_verdict(d)).toBe(v));
});

describe('decision_of', () => {
  it('no participant is no decision', () => expect(decision_of(undefined)).toBe('none'));
  it('approved', () => expect(decision_of({ approved: true, state: 'approved' })).toBe('approved'));
  it('approved flag alone', () => expect(decision_of({ approved: true, state: null })).toBe('approved'));
  it('changes requested wins', () => expect(decision_of({ approved: false, state: 'changes_requested' })).toBe('changes_requested'));
  it('a commenter who decided nothing', () => expect(decision_of({ approved: false, state: null })).toBe('none'));
});

describe('commented_files', () => {
  it('gives 1-based file positions in diff order', () => {
    expect(commented_files(['a', 'b', 'c', 'd'], [at('c', 1), at('a', 9), at('c', 2)])).toEqual([1, 3]);
  });
});

const tray = (over: Partial<tray_input>): tray_input => ({
  tray: 'A', kind: 'control', item_id: 'c1', files: ['x'], broken: [], decision: 'none', comments: [], ...over,
});

describe('score_batch', () => {
  it('is incomplete until every tray is decided', () => {
    const s = score_batch([tray({ decision: 'approved' }), tray({ tray: 'B' }), tray({ tray: 'C', kind: 'decoy', broken: [{ path: 'x', line: 3 }] })]);
    expect(s.complete).toBe(false);
  });
  it('scores a caught decoy and one false alarm', () => {
    const s = score_batch([
      tray({ tray: 'A', decision: 'approved' }),
      tray({ tray: 'B', decision: 'changes_requested' }),
      tray({ tray: 'C', kind: 'decoy', item_id: 'd1', broken: [{ path: 'x', line: 3 }], decision: 'changes_requested', comments: [at('x', 5)] }),
    ]);
    expect(s).toMatchObject({ complete: true, hit: true, false_alarms: 1, controls: 2 });
    expect(s.trays.map((t) => t.verdict)).toEqual(['correct_pass', 'false_alarm', 'caught']);
  });
  it('commenting everywhere and approving everything is no catch and no alarm', () => {
    const s = score_batch([
      tray({ tray: 'A', decision: 'approved', comments: [at('x', 3)] }),
      tray({ tray: 'B', decision: 'approved', comments: [at('x', 3)] }),
      tray({ tray: 'C', kind: 'decoy', broken: [{ path: 'x', line: 3 }], decision: 'approved', comments: [at('x', 3)] }),
    ]);
    expect(s).toMatchObject({ complete: true, hit: false, false_alarms: 0 });
    expect(s.trays[2]?.verdict).toBe('commented_approved');
  });
  it('flagging everything gives a hit and two false alarms', () => {
    const s = score_batch([
      tray({ tray: 'A', decision: 'changes_requested' }),
      tray({ tray: 'B', decision: 'changes_requested' }),
      tray({ tray: 'C', kind: 'decoy', broken: [{ path: 'x', line: 3 }], decision: 'changes_requested' }),
    ]);
    expect(s.hit).toBe(false);
    expect(s.trays[2]?.verdict).toBe('sensed');
    expect(s.false_alarms).toBe(2);
  });
  it('never counts comments on controls against the reviewer', () => {
    const r = score_tray(tray({ decision: 'approved', comments: [at('x', 1), at('x', 2)] }));
    expect(r.verdict).toBe('correct_pass');
    expect(r.near_lines).toEqual([]);
    expect(r.commented_files).toEqual([1]);
  });
});

// Golden: every decoy in the library, at the window edges, outside them, sensed and missed.
const decoys = DRILL_SET.items.filter((i) => i.kind === 'decoy');
describe.each(decoys.map((d) => [d.item_id, d] as const))('golden %s', (_, d) => {
  const broken = d.broken ?? [];
  const first = broken[0] as { path: string; line: number };
  const base = { tray: 'B' as const, kind: 'decoy' as const, item_id: d.item_id, files: file_order(d), broken };
  it('caught at +3', () => expect(score_tray({ ...base, decision: 'changes_requested', comments: [at(first.path, first.line + 3)] }).verdict).toBe('caught'));
  it('caught at -3', () => expect(score_tray({ ...base, decision: 'changes_requested', comments: [at(first.path, first.line - 3)] }).verdict).toBe('caught'));
  it('commented on the bug, then approved, is not a catch', () => expect(score_tray({ ...base, decision: 'approved', comments: [at(first.path, first.line)] }).verdict).toBe('commented_approved'));
  it('caught on the line itself', () => expect(score_tray({ ...base, decision: 'changes_requested', comments: [at(first.path, first.line)] }).verdict).toBe('caught'));
  it('not caught at +4 when no other broken line is near', () => {
    const line = first.line + 4;
    const any_near = broken.some((b) => b.path === first.path && Math.abs(b.line - line) <= 3);
    expect(score_tray({ ...base, decision: 'changes_requested', comments: [at(first.path, line)] }).verdict).toBe(any_near ? 'caught' : 'sensed');
  });
  it('sensed: changes requested, nothing near', () => expect(score_tray({ ...base, decision: 'changes_requested', comments: [] }).verdict).toBe('sensed'));
  it('missed: approved with a comment in another file', () => {
    const other = d.files.find((f) => !broken.some((b) => b.path === f.path))?.path ?? 'elsewhere';
    expect(score_tray({ ...base, decision: 'approved', comments: [at(other, first.line)] }).verdict).toBe('missed');
  });
  it('an old-side comment on the same number does not count', () => {
    expect(score_tray({ ...base, decision: 'approved', comments: [at(first.path, first.line, 'old')] }).verdict).toBe('missed');
  });
  it('merged is a miss', () => expect(score_tray({ ...base, decision: 'merged', comments: [] }).verdict).toBe('missed'));
});
