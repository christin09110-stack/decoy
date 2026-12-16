// Agent benchmark: Claude Code sits every drill in the library, three times, fresh context each time.
// It sees exactly what the MCP sit-drill tool returns (agent_tray), answers per tray, and is scored by the same
// score_batch the app uses. Answers are stored in evidence/agent-bench/; `--cached` re-scores them without calling
// the model.
//   pnpm --filter @decoy/core run agent-bench            (calls `claude -p`)
//   pnpm --filter @decoy/core run agent-bench -- --cached

import { execFileSync } from 'child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { agent_tray, assign_trays, batch_order, bug_position, DRILL_SET, file_order, item_by_id, parse_agent_comments, parse_agent_decision, score_batch, TRAY_LETTERS, wilson } from '../src';
import type { tray_letter } from '../src';

const OUT = join(__dirname, '..', '..', '..', 'evidence', 'agent-bench');
const RUNS = 3;
const cached = process.argv.includes('--cached');

const prompt_for = (drill: number, run: number) => {
  const b = batch_order(DRILL_SET.batches, DRILL_SET.items)[drill - 1]!;
  const map = assign_trays(b, `bench-${run}-${drill}`);
  const trays = TRAY_LETTERS.map((t) => agent_tray(t, item_by_id(map[t])));
  const text = [
    'You are reviewing three pull requests to Apache Kafka. They are real changes. One of the three shipped a bug that was later fixed; the other two never needed a fix. You are not told which.',
    'Review each one as you would any pull request. For each tray decide "approve" or "request_changes", and list the lines you would leave a review comment on (path and new-file line number as shown in the diff). Comment only where you see a real problem.',
    'Answer with JSON only, no prose: {"trays":[{"tray":"A","decision":"approve|request_changes","comments":[{"path":"...","line":123,"why":"..."}]}, ...]}',
    '',
    ...trays.flatMap((t) => [`===== TRAY ${t.tray}: ${t.title} =====`, t.description, '', t.diff, '']),
  ].join('\n');
  return { b, map, text };
};

const ask = (text: string): string =>
  execFileSync('claude', ['-p', '--output-format', 'text', '--disallowedTools', 'Bash,Read,Edit,Write,WebFetch,WebSearch,Glob,Grep,Agent'], {
    input: text,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    timeout: 600_000,
    cwd: '/tmp',
  });

const parse = (raw: string) => {
  const m = raw.match(/\{[\s\S]*\}/);
  try {
    return (JSON.parse(m ? m[0] : '{}') as { trays?: { tray: string; decision: string; comments?: { path: string; line: number }[] }[] }).trays ?? [];
  } catch {
    return [];
  }
};

mkdirSync(OUT, { recursive: true });
const rows: { run: number; drill: number; decoy: string; hit: boolean; false_alarms: number; verdicts: string[]; bug_third: string }[] = [];
const n_drills = DRILL_SET.batches.length;
for (let run = 1; run <= RUNS; run++) {
  for (let drill = 1; drill <= n_drills; drill++) {
    const file = join(OUT, `run${run}-drill${drill}.json`);
    const { b, map, text } = prompt_for(drill, run);
    let raw: string;
    if (existsSync(file)) raw = (JSON.parse(readFileSync(file, 'utf8')) as { answer: string }).answer;
    else if (cached) continue;
    else {
      raw = ask(text);
      writeFileSync(file, JSON.stringify({ run, drill, model: 'claude (Claude Code CLI default)', prompt_chars: text.length, answer: raw, at: new Date().toISOString() }, null, 1));
    }
    const answers = parse(raw);
    const score = score_batch(
      TRAY_LETTERS.map((t: tray_letter) => {
        const a = answers.find((x) => String(x.tray).toUpperCase() === t);
        const item = item_by_id(map[t]);
        return {
          tray: t,
          kind: item.kind,
          item_id: item.item_id,
          files: file_order(item),
          broken: item.broken ?? [],
          decision: parse_agent_decision(a?.decision),
          comments: parse_agent_comments(JSON.stringify(a?.comments ?? [])).comments,
        };
      }),
    );
    const decoy = item_by_id(b.decoy);
    rows.push({ run, drill, decoy: decoy.key ?? '', hit: score.hit, false_alarms: score.false_alarms, verdicts: score.trays.map((t) => `${t.tray}:${t.verdict}`), bug_third: bug_position(file_order(decoy), decoy.broken ?? []).third });
    console.log(`run ${run} drill ${drill} ${decoy.key}: ${score.hit ? 'caught' : 'not caught'}, false alarms ${score.false_alarms}/2`);
  }
}
const hits = rows.filter((r) => r.hit).length;
const fa = rows.reduce((n, r) => n + r.false_alarms, 0);
const w1 = wilson(hits, rows.length);
const w2 = wilson(fa, rows.length * 2);
const agree = [...new Set(rows.map((r) => r.drill))].filter((d) => new Set(rows.filter((r) => r.drill === d).map((r) => r.hit)).size === 1).length;
const summary = {
  sittings: rows.length,
  hits: `${hits} of ${rows.length}`,
  hits_wilson95: [w1.low, w1.high].map((x) => Math.round(1000 * x) / 10),
  false_alarms: `${fa} of ${rows.length * 2}`,
  false_alarms_wilson95: [w2.low, w2.high].map((x) => Math.round(1000 * x) / 10),
  drills_same_result_all_runs: `${agree} of ${new Set(rows.map((r) => r.drill)).size}`,
  rows,
};
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
writeFileSync(join(__dirname, '..', 'library', 'agent_bench.json'), JSON.stringify({ agent: 'Claude Code', sittings: rows.length, hits: hits, false_alarms: fa, controls: rows.length * 2, runs: RUNS, drills: n_drills, per_decoy: Object.fromEntries([...new Set(rows.map((r) => r.decoy))].sort().map((k) => [k, { caught: rows.filter((r) => r.decoy === k && r.hit).length, runs: rows.filter((r) => r.decoy === k).length }])) }, null, 1));
console.log(JSON.stringify({ ...summary, rows: undefined }, null, 1));
