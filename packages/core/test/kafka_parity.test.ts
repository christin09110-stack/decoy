import { readFileSync } from 'fs';
import { join } from 'path';
import { score_github_review } from '../src/kafka';
import type { gh_comment, gh_review, kafka_broken } from '../src/kafka';

const DATA = join(__dirname, '..', '..', '..', 'data-pipeline', 'kafka_reviews');
const rows = readFileSync(join(DATA, 'scored.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { pr: number; broken: kafka_broken[]; approved: boolean; hit: boolean; n_inline_nonauthor: number; author: string });
const reviews = JSON.parse(readFileSync(join(DATA, 'reviews_min.json'), 'utf8')) as Record<string, { author: string; reviews: gh_review[]; comments: gh_comment[] }>;

describe('engine reproduces every row of the Kafka measurement', () => {
  it.each(rows.map((r) => [r.pr, r] as const))('#%i', (pr, r) => {
    const d = reviews[String(pr)]!;
    const s = score_github_review(d.author, r.broken, d.reviews, d.comments);
    expect({ approved: s.approved, hit: s.hit, n: s.n_inline_nonauthor }).toEqual({ approved: r.approved, hit: r.hit, n: r.n_inline_nonauthor });
  });
});

describe('score_github_review details', () => {
  const broken: kafka_broken[] = [{ orig_line: 50, path_in_B: 'a.java', path_in_Fparent: 'a2.java' }];
  const c = (over: Partial<gh_comment>): gh_comment => ({ id: 1, user: { login: 'rev' }, path: 'a.java', line: 50, ...over });
  it('ignores the author', () => expect(score_github_review('rev', broken, [], [c({})]).hit).toBe(false));
  it('replies inherit the root anchor', () => {
    const s = score_github_review('auth', broken, [], [c({ id: 1, user: { login: 'auth' }, line: 52 }), c({ id: 2, in_reply_to_id: 1, line: 999 })]);
    expect(s.hit_ids).toEqual([2]);
  });
  it('falls back to original_line and spans', () => {
    expect(score_github_review('x', broken, [], [c({ line: null, original_line: 60, original_start_line: 45 })]).hit).toBe(true);
  });
  it('matches the path in F\'s parent too', () => expect(score_github_review('x', broken, [], [c({ path: 'a2.java' })]).hit).toBe(true));
  it('comments with no line are skipped', () => expect(score_github_review('x', broken, [], [c({ line: null, original_line: null })]).hit).toBe(false));
  it('approvals by the author or deleted users do not count', () => {
    const s = score_github_review('x', broken, [{ state: 'APPROVED', user: { login: 'x' } }, { state: 'APPROVED', user: null }, { state: 'COMMENTED', user: { login: 'y' } }], []);
    expect(s.approved).toBe(false);
  });
  it('a reply to a missing root uses itself', () => expect(score_github_review('x', broken, [], [c({ in_reply_to_id: 77 })]).hit).toBe(true));
  it('deleted users are not reviewers', () => expect(score_github_review('x', broken, [], [c({ user: null })]).n_inline_nonauthor).toBe(0));
});
