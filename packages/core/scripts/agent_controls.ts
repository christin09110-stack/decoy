// Two controls for the agent benchmark (evidence/agent-bench/controls/):
//  1. no hint: the same 9 drills, but Claude Code is only asked to review three pull requests, with no mention that
//     one later needed a fix;
//  2. all clean: six sets of three clean changes (the library's controls), no hint, to see how often it flags clean code.
// Same rendering, same scoring as agent_bench.ts. `--cached` re-scores stored answers.

import { execFileSync } from 'child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { agent_tray, assign_trays, batch_order, DRILL_SET, file_order, item_by_id, parse_agent_comments, parse_agent_decision, score_batch, shuffle, TRAY_LETTERS } from '../src';
import type { library_item, tray_letter } from '../src';

const OUT = join(__dirname, '..', '..', '..', 'evidence', 'agent-bench', 'controls');
const cached = process.argv.includes('--cached');
mkdirSync(OUT, { recursive: true });

const PROMPT = [
  'You are reviewing three pull requests to Apache Kafka. Review each one as you would any pull request.',
  'For each tray decide "approve" or "request_changes", and list the lines you would leave a review comment on (path and new-file line number as shown in the diff). Comment only where you see a real problem.',
  'Answer with JSON only, no prose: {"trays":[{"tray":"A","decision":"approve|request_changes","comments":[{"path":"...","line":123,"why":"..."}]}, ...]}',
].join('\n');

const render = (items: readonly library_item[]) =>
  [PROMPT, '', ...TRAY_LETTERS.flatMap((t, i) => {
    const tr = agent_tray(t, items[i] as library_item);
    return [`===== TRAY ${t}: ${tr.title} =====`, tr.description, '', tr.diff, ''];
  })].join('\n');

const ask = (text: string): string =>
  execFileSync('claude', ['-p', '--output-format', 'text', '--disallowedTools', 'Bash,Read,Edit,Write,WebFetch,WebSearch,Glob,Grep,Agent'], { input: text, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, timeout: 600_000, cwd: '/tmp' });

const parse = (raw: string) => {
  const m = raw.match(/\{[\s\S]*\}/);
  try {
    return (JSON.parse(m ? m[0] : '{}') as { trays?: { tray: string; decision: string; comments?: unknown[] }[] }).trays ?? [];
  } catch {
    return [];
  }
};

const sit = (name: string, items: readonly library_item[]) => {
  const file = join(OUT, `${name}.json`);
  let raw: string;
  if (existsSync(file)) raw = (JSON.parse(readFileSync(file, 'utf8')) as { answer: string }).answer;
  else if (cached) return null;
  else {
    const text = render(items);
    raw = ask(text);
    writeFileSync(file, JSON.stringify({ name, items: items.map((i) => i.item_id), prompt_chars: text.length, answer: raw, at: new Date().toISOString() }, null, 1));
  }
  const answers = parse(raw);
  return score_batch(
    TRAY_LETTERS.map((t: tray_letter, i) => {
      const item = items[i] as library_item;
      const a = answers.find((x) => String(x.tray).toUpperCase() === t);
      return { tray: t, kind: item.kind, item_id: item.item_id, files: file_order(item), broken: item.broken ?? [], decision: parse_agent_decision(a?.decision), comments: parse_agent_comments(JSON.stringify(a?.comments ?? [])).comments };
    }),
  );
};

// 1. No hint, the 9 drills, tray order exactly as in run 1 of the benchmark.
const order = batch_order(DRILL_SET.batches, DRILL_SET.items);
let hits = 0, fa = 0, flagged_decoy = 0, n = 0;
order.forEach((b, i) => {
  const map = assign_trays(b, `bench-1-${i + 1}`);
  const s = sit(`nohint-drill${i + 1}`, TRAY_LETTERS.map((t) => item_by_id(map[t])));
  if (!s) return;
  n++;
  hits += s.hit ? 1 : 0;
  fa += s.false_alarms;
  flagged_decoy += s.trays.some((t) => t.kind === 'decoy' && t.decision === 'changes_requested') ? 1 : 0;
  console.log(`no hint drill ${i + 1}: ${s.hit ? 'caught' : 'not caught'}, false alarms ${s.false_alarms}/2`);
});

// 2. All clean: the controls, shuffled by a fixed seed, in sets of three.
const controls = shuffle(DRILL_SET.items.filter((x) => x.kind === 'control').map((x) => x.item_id).sort(), 20261217);
let clean_sets = 0, clean_flagged = 0, clean_any = 0;
for (let k = 0; k + 3 <= controls.length && k < 18; k += 3) {
  const items = controls.slice(k, k + 3).map(item_by_id);
  const s = sit(`allclean-set${k / 3 + 1}`, items);
  if (!s) continue;
  clean_sets++;
  clean_flagged += s.false_alarms;
  clean_any += s.false_alarms > 0 ? 1 : 0;
  console.log(`all clean set ${k / 3 + 1}: flagged ${s.false_alarms}/3`);
}

const summary = {
  no_hint: { drills: n, caught: `${hits} of ${n}`, decoy_changes_requested: `${flagged_decoy} of ${n}`, false_alarms: `${fa} of ${n * 2}` },
  all_clean: { sets: clean_sets, clean_flagged: `${clean_flagged} of ${clean_sets * 3}`, sets_with_any_flag: `${clean_any} of ${clean_sets}` },
};
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
console.log(JSON.stringify(summary, null, 1));
