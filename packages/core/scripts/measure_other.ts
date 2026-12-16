// Scores the Flink and Spark runs (data-pipeline/other_repos, pre-registered in PREREG.md) with the same engine
// function that scores Kafka and the app's drills. Writes data-pipeline/other_repos/RESULT.json and prints a table.
//   pnpm --filter @decoy/core run measure-other

import { existsSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { score_github_review, wilson } from '../src';
import type { gh_comment, gh_review, kafka_broken } from '../src';

const ROOT = join(__dirname, '..', '..', '..', 'data-pipeline', 'other_repos');
type row = { pr: number; primary: boolean; key: string; broken: kafka_broken[] };
type pr_data = { author: string; merged: boolean; reviews: gh_review[]; comments: gh_comment[] };

const pct = (k: number, n: number) => {
  if (n === 0) return 'n/a';
  const w = wilson(k, n);
  return `${((100 * k) / n).toFixed(1)}%, Wilson 95% ${(100 * w.low).toFixed(1)}–${(100 * w.high).toFixed(1)}`;
};

const result: Record<string, unknown> = {};
for (const project of ['flink', 'spark']) {
  const sel = join(ROOT, 'data', project, 'selected.jsonl');
  const rev = join(ROOT, 'data', project, 'reviews_min.json');
  if (!existsSync(sel) || !existsSync(rev)) {
    result[project] = { measured: false };
    continue;
  }
  const rows = readFileSync(sel, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as row);
  const reviews = JSON.parse(readFileSync(rev, 'utf8')) as Record<string, pr_data>;
  const scored = rows.flatMap((r) => {
    const d = reviews[String(r.pr)];
    if (!d) return [];
    const s = score_github_review(d.author, r.broken, d.reviews, d.comments);
    return [{ pr: r.pr, key: r.key, primary: r.primary, merged: d.merged, approved: s.approved, hit: s.hit, inline: s.n_inline_nonauthor }];
  });
  const prim = scored.filter((x) => x.primary && x.approved);
  const all = scored.filter((x) => x.approved);
  const p_miss = prim.filter((x) => !x.hit).length;
  const a_miss = all.filter((x) => !x.hit).length;
  result[project] = {
    measured: true,
    selected: rows.length,
    with_review_data: scored.length,
    primary_selected: rows.filter((r) => r.primary).length,
    primary_approved: prim.length,
    primary_no_comment_near: p_miss,
    primary_text: `${p_miss} of ${prim.length} (${pct(p_miss, prim.length)})`,
    all_approved: all.length,
    all_no_comment_near: a_miss,
    all_text: `${a_miss} of ${all.length} (${pct(a_miss, all.length)})`,
    primary_no_inline_comment_at_all: prim.filter((x) => x.inline === 0).length,
    rows: scored,
  };
  console.log(`${project}: primary ${p_miss} of ${prim.length} approved without a comment near the lines that broke (${pct(p_miss, prim.length)}); all sizes ${a_miss} of ${all.length}`);
}
writeFileSync(join(ROOT, 'RESULT.json'), JSON.stringify(result, null, 1));
