import { createHash } from 'crypto';
import { FORTNIGHT_MS, is_safe_target, MAX_SOURCE_LINES, may_deal_unasked, may_read_results, may_unseal, MIN_TEAM, reviewer_key, source_lines, strip_text, team_gate, within_size } from '../src/guards';
import { DRILL_SET } from '../src/library';

describe('rule 1: results go only to the reviewer', () => {
  it('owner may read', () => expect(may_read_results('acc-1', 'acc-1')).toBe(true));
  it('a lead may not read someone else', () => expect(may_read_results('lead', 'acc-1')).toBe(false));
  it('an anonymous caller may not read', () => expect(may_read_results(undefined, 'acc-1')).toBe(false));
  it('an empty caller may not read', () => expect(may_read_results('', '')).toBe(false));
});

describe('rule 2: team counts only past three reviewers', () => {
  it.each([0, 1, 2])('%i reviewers: hidden', (n) => expect(team_gate(n).visible).toBe(false));
  it.each([3, 4, 50])('%i reviewers: shown', (n) => expect(team_gate(n)).toEqual({ visible: true }));
  it('says why', () => expect(team_gate(1)).toMatchObject({ reason: expect.stringContaining('Too few reviewers') }));
  it('floor is three', () => expect(MIN_TEAM).toBe(3));
});

describe('rule 3: cost cap', () => {
  const now = '2026-12-16T12:00:00Z';
  it('never dealt: may deal', () => expect(may_deal_unasked(undefined, now)).toBe(true));
  it('dealt 13 days ago: may not', () => expect(may_deal_unasked('2026-12-03T12:00:00Z', now)).toBe(false));
  it('dealt exactly 14 days ago: may', () => expect(may_deal_unasked('2026-12-02T12:00:00Z', now)).toBe(true));
  it('a fortnight in ms', () => expect(FORTNIGHT_MS).toBe(1_209_600_000));
  it('cap is 150 source lines', () => expect(MAX_SOURCE_LINES).toBe(150));
  it('counts only non-test source', () => {
    expect(source_lines({ files: [
      { path: 'core/src/main/java/A.java', status: 'M', added: 10, deleted: 2 },
      { path: 'core/src/test/java/ATest.java', status: 'M', added: 500, deleted: 0 },
      { path: 'docs/x.md', status: 'M', added: 30, deleted: 0 },
      { path: 'core/src/main/scala/B.scala', status: 'A', added: 5, deleted: 0 },
      { path: 'jmh-benchmarks/src/main/java/C.java', status: 'M', added: 9, deleted: 0 },
      { path: 'clients/src/testFixtures/java/D.java', status: 'M', added: 9, deleted: 0 },
      { path: 'test-common/src/main/java/E.java', status: 'M', added: 9, deleted: 0 },
    ] })).toBe(17);
  });
  it.each(DRILL_SET.items.map((i) => [i.item_id, i] as const))('library item %s is within the cap', (_, i) => expect(within_size(i)).toBe(true));
  it('rejects an oversized change', () => expect(within_size({ files: [{ path: 'a/src/main/java/A.java', status: 'M', added: 151, deleted: 0 }] })).toBe(false));
});

describe('rule 5: drills never ship', () => {
  it('drill base branches are safe', () => expect(is_safe_target('drill/base-abc-a', 'main')).toBe(true));
  it('the default branch is never safe', () => expect(is_safe_target('main', 'main')).toBe(false));
  it('a drill head branch is not a target', () => expect(is_safe_target('drill/abc-a', 'main')).toBe(false));
  it('a default branch named like a drill base is still refused', () => expect(is_safe_target('drill/base-x', 'drill/base-x')).toBe(false));
  it('release branches are refused', () => expect(is_safe_target('release/3.9', 'main')).toBe(false));
  it('queue-drill bases are safe', () => expect(is_safe_target('trunk-k7q2xmb', 'main')).toBe(true));
  it('a plain trunk is never a target', () => expect(is_safe_target('trunk', 'main')).toBe(false));
  it('a queue-drill base that is the default branch is refused', () => expect(is_safe_target('trunk-k7q2xmb', 'trunk-k7q2xmb')).toBe(false));
});

describe('sealed tray map', () => {
  it('stays sealed with a tray undecided', () => expect(may_unseal(['approved', 'none', 'approved'])).toBe(false));
  it('stays sealed with fewer than three', () => expect(may_unseal(['approved', 'approved'])).toBe(false));
  it('opens when all three are decided', () => expect(may_unseal(['approved', 'changes_requested', 'merged'])).toBe(true));
});

describe('rule 6: no comment text kept', () => {
  it('drops everything but the position', () => {
    const kept = strip_text({ path: 'a', line: 3, side: 'new' as const, text: 'this is wrong', user: 'x' });
    expect(kept).toEqual({ path: 'a', line: 3, side: 'new' });
  });
  it('hashes reviewer ids with a salt', () => {
    const h = (s: string) => createHash('sha256').update(s).digest('hex');
    expect(reviewer_key('acc', 'salt', h)).toBe(h('salt:acc'));
    expect(reviewer_key('acc', 'salt', h)).not.toContain('acc');
  });
});
