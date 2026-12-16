// `pnpm measure`: re-scores every Kafka PR in the measurement with the same engine the app uses and checks the
// result against the committed numbers. Prints MATCH or MISMATCH and exits non-zero on a mismatch.

import { readFileSync } from 'fs';
import { join } from 'path';
import { score_github_review, wilson } from '../src';
import type { gh_comment, gh_review, kafka_broken } from '../src';

const DATA = join(__dirname, '..', '..', '..', 'data-pipeline');
const jsonl = (p: string): Record<string, unknown>[] => readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

type row = { pr: number; primary: boolean; broken: kafka_broken[]; hit?: boolean; approved?: boolean };
type pr_data = { author: string; reviews: gh_review[]; comments: gh_comment[] };

const selected = jsonl(join(DATA, 'kafka_reviews', 'selected.jsonl')) as unknown as row[];
const scored = new Map((jsonl(join(DATA, 'kafka_reviews', 'scored.jsonl')) as unknown as row[]).map((r) => [r.pr, r]));
const reviews = JSON.parse(readFileSync(join(DATA, 'kafka_reviews', 'reviews_min.json'), 'utf8')) as Record<string, pr_data>;
const calls = JSON.parse(readFileSync(join(DATA, 'handcheck', 'handcheck_calls.json'), 'utf8')) as { pr: number; hand: string; full_check?: string }[];
const anchors = new Map(jsonl(join(DATA, 'handcheck', 'anchors.jsonl')).map((r) => [r.pr as number, r.reanchored_hit as boolean]));

let parity_fail = 0;
const engine = selected.map((r) => {
  const d = reviews[String(r.pr)];
  const s = d ? score_github_review(d.author, r.broken, d.reviews, d.comments) : { approved: false, hit: false };
  const want = scored.get(r.pr);
  if (!want || want.approved !== s.approved || want.hit !== s.hit) {
    parity_fail++;
    console.log(`parity: #${r.pr} engine approved=${s.approved} hit=${s.hit}, committed approved=${want?.approved} hit=${want?.hit}`);
  }
  return { pr: r.pr, primary: r.primary, approved: s.approved, hit: s.hit };
});

const count = (rows: typeof engine, hit_of: (pr: number, auto: boolean) => boolean) => {
  const approved = rows.filter((r) => r.primary && r.approved);
  const misses = approved.filter((r) => !hit_of(r.pr, r.hit)).length;
  return { misses, of: approved.length };
};

const prereg_hand = new Map(calls.map((c) => [c.pr, c.hand === 'hit']));
const auto = count(engine, (_, h) => h);
const prereg = count(engine, (pr, h) => prereg_hand.get(pr) ?? h);
const full = count(engine, (pr, h) => anchors.get(pr) ?? h);

const pct = (k: number, n: number) => {
  const w = wilson(k, n);
  return `${((100 * k) / n).toFixed(1)}%, Wilson 95% ${(100 * w.low).toFixed(1)}-${(100 * w.high).toFixed(1)}`;
};
console.log(`rows scored by the engine: ${engine.length}; parity with scored.jsonl: ${engine.length - parity_fail} of ${engine.length}`);
console.log(`automatic (PREREG rule):         ${auto.misses} of ${auto.of} approved without a comment on the lines that broke (${pct(auto.misses, auto.of)})`);
console.log(`after the PREREG hand-check:     ${prereg.misses} of ${prereg.of} (${pct(prereg.misses, prereg.of)})`);
console.log(`every row re-anchored (headline): ${full.misses} of ${full.of} (${pct(full.misses, full.of)})`);

const ok = parity_fail === 0 && auto.misses === 23 && auto.of === 39 && prereg.misses === 23 && full.misses === 21 && full.of === 39;
console.log(ok ? 'MATCH' : 'MISMATCH');
process.exit(ok ? 0 : 1);
