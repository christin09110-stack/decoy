// Writes ui/fixtures/*.json: what each screen receives, produced by the real services on the in-memory Bitbucket.
// Used by the UI dev server (?fixture=<name>) and the Playwright screenshots. Run: pnpm --filter @decoy/bitbucket-app fixtures
import { createHash } from 'crypto';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { deal, file_order, item_by_id, prng, TRAY_LETTERS, unplayed } from '@decoy/core';
import type { tray_letter } from '@decoy/core';
import { library_choices, library_of } from '@decoy/core/dist/src/libraries';
import { bb_api } from '../src/bb_rest';
import { DRILL_REPO, library_of_batch, load_batch, load_step, start_sitting, view_of } from '../src/drill';
import type { drill_deps } from '../src/drill';
import { HEADLINE } from '../src/headline';
import { reveal } from '../src/reveal';
import { keys } from '../src/store';
import type { batch_record } from '../src/store';
import { team_view } from '../src/team';
import { send_surprise, surprise_check, surprise_of, surprise_step, surprise_view_of } from '../src/surprise';
import { act, fake_send, memory_store, new_world } from './fake_bitbucket';

const OUT = join(__dirname, '..', 'ui', 'fixtures');
const WS = '{ws-uuid}';
const ME = 'acc-judge';
// FIXTURE_PREFIX=team- (with core built from DECOY_LIBRARY) writes the room and reveal screens for a team library.
const PREFIX = process.env.FIXTURE_PREFIX ?? '';
const HTML = PREFIX ? `https://bitbucket.org/decoy-drills/${DRILL_REPO}` : 'https://bitbucket.org/decoy-drills/decoy-drill-kafka';

const world = new_world();
const store = memory_store();
let clock = Date.parse('2026-12-16T10:00:00Z');
const d: drill_deps = {
  store,
  bb: bb_api(fake_send(world)),
  now: () => new Date((clock += 60_000)).toISOString(),
  rand: prng(7),
  hash_id: async (a) => createHash('sha256').update(`s:${a}`).digest('hex').slice(0, 24),
};

const write = (name: string, data: Record<string, unknown>) => writeFileSync(join(OUT, `${PREFIX}${name}.json`), JSON.stringify(data, null, 1));
const me = () => d.hash_id(ME);
const html_of = (b: batch_record) => (library_of_batch(b).id === 'commons-lang' ? 'https://bitbucket.org/decoy-drills/commons-lang-sandbox' : HTML);
const room = async (b: batch_record | null) => ({
  libraries: library_choices(),
  surprise: surprise_view_of(await surprise_of(store, WS, await me())),
  dealing: { on: false, changed_at: '' },
  author: { active: false, is_you: false, until: null },
  headline: HEADLINE,
  batch: b ? view_of(b, html_of(b)) : null,
  team: await team_view(store, WS, await me()),
});

const main = async () => {
  mkdirSync(OUT, { recursive: true });
  const empty = await room(null);
  write('room-empty', { room: empty, sit: null });

  const started = await start_sitting(d, WS, ME);
  const mid = await load_step(d, started.batch_id, ME);
  const loading = await load_step(d, started.batch_id, ME);
  const loading_room = await room(loading ?? mid ?? null);
  write('room-loading', { room: loading_room, load: loading_room });
  await load_batch(d, started.batch_id, ME);
  const b = (await store.get<batch_record>(keys.batch(started.batch_id))) as batch_record;
  write('room-ready', { room: await room(b), reveal: { sealed: true, decided: { A: true, B: false, C: false }, decisions: { A: 'approved', B: 'none', C: 'none' } } });

  // The judge's sitting for the screenshots: comments near the broken line on the decoy and asks for changes (a catch;
  // commenting then approving is scored "commented, then approved" since the engine split that out), flags one control.
  const t = TRAY_LETTERS.find((x) => b.tray_map[x] === b.decoy) as tray_letter;
  const broken = item_by_id(b.decoy).broken?.[1] ?? item_by_id(b.decoy).broken?.[0];
  const others = TRAY_LETTERS.filter((x) => x !== t);
  act(world, DRILL_REPO, b.prs[t] as number, ME, { comments: broken ? [{ path: broken.path, line: broken.line - 1 }] : [], decision: 'request-changes' });
  act(world, DRILL_REPO, b.prs[others[0] as tray_letter] as number, ME, { decision: 'approve' });
  act(world, DRILL_REPO, b.prs[others[1] as tray_letter] as number, ME, { decision: 'request-changes' });
  const caught = await reveal(d, b.batch_id, ME);
  const after = (await store.get<batch_record>(keys.batch(b.batch_id))) as batch_record;
  write('room-caught', { room: await room(after), reveal: caught });
  write('panel-reveal', { panel: { kind: 'drill', tray: t, batch_id: b.batch_id, reveal: caught, ready: true } });
  write('panel-sealed', { panel: { kind: 'drill', tray: 'B', batch_id: b.batch_id, reveal: { sealed: true, decided: { A: true, B: false, C: false }, decisions: { A: 'approved', B: 'none', C: 'none' } }, ready: true, batch: view_of(b, HTML) } });

  // Second batch, approved straight through: a miss.
  const s2 = await start_sitting(d, WS, ME);
  await load_batch(d, s2.batch_id, ME);
  const b2 = (await store.get<batch_record>(keys.batch(s2.batch_id))) as batch_record;
  for (const x of TRAY_LETTERS) act(world, DRILL_REPO, b2.prs[x] as number, ME, { decision: 'approve' });
  const missed = await reveal(d, b2.batch_id, ME);
  write('room-missed', { room: await room((await store.get<batch_record>(keys.batch(b2.batch_id))) as batch_record), reveal: missed });
  if (PREFIX) {
    console.log(`${PREFIX}fixtures written to`, OUT);
    return;
  }

  // Dealer on a real pull request: apache/kafka #21992's five files, three reviewers.
  const real = item_by_id('c21992');
  const files = file_order(real);
  const reviewers = [ME, 'acc-2', 'acc-3'];
  const hands = deal(files, reviewers);
  const card = {
    kind: 'deal',
    files,
    reviewers: hands.length,
    mine: hands.find((h) => h.reviewer === ME) ?? null,
    unplayed: unplayed(files, [{ path: files[0] as string }]),
    weighted: false,
    starts: hands.map((h) => h.start_index),
    pr_url: 'https://bitbucket.org/decoy-drills/kafka-sandbox/pull-requests/12',
  };
  write('card-deal', { card, panel: { kind: 'real', card } });
  write('panel-idle', { panel: { kind: 'real', card: { kind: 'deal', files: ['clients/src/main/java/org/apache/kafka/common/utils/Utils.java'], reviewers: 1, mine: null, unplayed: [], weighted: false, starts: [1], pr_url: '' } } });
  write('panel-hand', { panel: { kind: 'real', card } });
  write('card-drill', { card: { kind: 'drill', tray: 'B', files: file_order(item_by_id(b.decoy)), batch_id: b.batch_id, revealed: false } });

  // Team of three for the workspace page.
  for (const who of ['acc-2', 'acc-3']) {
    world.users.set(who, `{${who}}`);
    const s = await start_sitting(d, WS, who);
    await load_batch(d, s.batch_id, who);
    const bx = (await store.get<batch_record>(keys.batch(s.batch_id))) as batch_record;
    const tx = TRAY_LETTERS.find((x) => bx.tray_map[x] === bx.decoy) as tray_letter;
    for (const x of TRAY_LETTERS) act(world, DRILL_REPO, bx.prs[x] as number, who, { decision: x === tx ? 'request-changes' : 'approve' });
    await reveal(d, bx.batch_id, who);
  }
  write('team-three', { team: await team_view(store, WS, await me()), room: await room(null) });

  // A drill from the second library, Apache Commons Lang: caught, with one false alarm.
  const lang = library_of('commons-lang');
  const ls = await start_sitting(d, WS, ME, 'practice', undefined, 'commons-lang');
  await load_batch(d, ls.batch_id, ME);
  const lb = (await store.get<batch_record>(keys.batch(ls.batch_id))) as batch_record;
  const lt = TRAY_LETTERS.find((x) => lb.tray_map[x] === lb.decoy) as tray_letter;
  const lbroken = lang.item(lb.decoy).broken?.[0];
  const lothers = TRAY_LETTERS.filter((x) => x !== lt);
  act(world, lang.source.sandbox_repo, lb.prs[lt] as number, ME, { comments: lbroken ? [{ path: lbroken.path, line: lbroken.line }] : [], decision: 'request-changes' });
  act(world, lang.source.sandbox_repo, lb.prs[lothers[0] as tray_letter] as number, ME, { decision: 'approve' });
  act(world, lang.source.sandbox_repo, lb.prs[lothers[1] as tray_letter] as number, ME, { decision: 'request-changes' });
  const lang_caught = await reveal(d, lb.batch_id, ME);
  write('lang-room-caught', { room: await room((await store.get<batch_record>(keys.batch(lb.batch_id))) as batch_record), reveal: lang_caught });
  write('lang-panel-reveal', { panel: { kind: 'drill', tray: lt, batch_id: lb.batch_id, reveal: lang_caught, ready: true } });

  // The surprise drill: sent (on its way), in the pull requests, then decided and scored.
  const sent = await send_surprise(d, WS, ME);
  const on_its_way = await room(null);
  for (let i = 0; i < 6; i++) if ((await surprise_step(d, WS, ME))?.status !== 'loading') break;
  write('room-surprise-ready', { room: await room(null), surprise_check: await room(null) });
  const sb = (await store.get<batch_record>(keys.batch(sent.batch_id))) as batch_record;
  for (const x of TRAY_LETTERS) act(world, DRILL_REPO, sb.prs[x] as number, ME, { decision: 'approve' });
  await surprise_check(d, WS, ME);
  write('room-surprise-decided', { room: await room(null), reveal: await reveal(d, sb.batch_id, ME) });
  // Pressing the button on the first visit answers with the drill on its way.
  write('room-empty', { room: empty, sit: null, surprise: on_its_way });
  console.log('fixtures written to', OUT);
};

void main();
