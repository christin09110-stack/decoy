// "Send me a surprise drill": one blind drill dealt to the person who asks, by the daily job's own code (deal_blind),
// scored the same way when they decide. One at a time; works in a one-person workspace with no volunteer author.
import { createHash } from 'crypto';
import { prng, TRAY_LETTERS } from '@decoy/core';
import type { tray_letter } from '@decoy/core';
import { library_of } from '@decoy/core/dist/src/libraries';
import { bb_api } from '../src/bb_rest';
import { current_batch, DRILL_REPO, start_sitting, toggle_author } from '../src/drill';
import type { drill_deps } from '../src/drill';
import { deal_round, set_dealing } from '../src/dealing';
import { reveal } from '../src/reveal';
import type { open_reveal } from '../src/reveal';
import { keys } from '../src/store';
import type { batch_record, team_record } from '../src/store';
import { is_pending, send_surprise, surprise_check, surprise_of, surprise_step, surprise_view_of } from '../src/surprise';
import { card_view } from '../src/team';
import { act, fake_send, memory_store, new_world } from './fake_bitbucket';
import type { fake_world } from './fake_bitbucket';

const WS = '{ws-uuid}';
const JUDGE = 'acc-judge';

const setup = () => {
  const world = new_world();
  const store = memory_store();
  let clock = Date.parse('2026-12-16T10:00:00Z');
  const used: string[] = [];
  const d: drill_deps = {
    store,
    bb: bb_api(fake_send(world)),
    now: () => new Date((clock += 1000)).toISOString(),
    rand: prng(11),
    hash_id: async (a) => createHash('sha256').update(`s:${a}`).digest('hex').slice(0, 24),
    bb_as: (who) => {
      used.push(who);
      return bb_api(fake_send(world));
    },
  };
  return { world, store, d, used };
};

/** What the drill page does after the button: one step per call until it is ready. */
const send_and_load = async (d: drill_deps, who = JUDGE, library?: string) => {
  const sent = await send_surprise(d, WS, who, library);
  for (let i = 0; i < 6; i++) {
    const b = await surprise_step(d, WS, who);
    if (b?.status !== 'loading') break;
  }
  return (await d.store.get<batch_record>(keys.batch(sent.batch_id))) as batch_record;
};

const decoy_tray = (b: batch_record): tray_letter => TRAY_LETTERS.find((t) => b.tray_map[t] === b.decoy) as tray_letter;

const decide_all = (w: fake_world, b: batch_record, repo = DRILL_REPO, catch_it = false) => {
  const t = decoy_tray(b);
  const broken = library_of(b.library).item(b.decoy).broken![0]!;
  for (const x of TRAY_LETTERS) {
    act(w, repo, b.prs[x]!, JUDGE, x === t && catch_it ? { decision: 'request-changes', comments: [{ path: broken.path, line: broken.line }] } : { decision: 'approve' });
  }
};

describe('send me a surprise drill', () => {
  it('deals one blind drill into the review queue, with the person as reviewer', async () => {
    const { world, d } = setup();
    const b = await send_and_load(d);
    expect(b.mode).toBe('queue');
    expect(b.status).toBe('ready');
    const prs = world.repos.get(DRILL_REPO)!.prs;
    expect(prs).toHaveLength(3);
    for (const pr of prs) {
      expect(pr.destination).toMatch(/^trunk-[a-z2-9]{6}[abc]$/);
      expect(pr.source).not.toMatch(/drill/);
      expect(`${pr.title} ${pr.description}`).not.toMatch(/drill|decoy|one of three|surprise/i);
      expect(pr.participants.map((p) => p.user.uuid)).toEqual(['{judge-uuid}']);
    }
  });

  it('reports progress while it loads, and never the titles or which change is which', async () => {
    const { store, d } = setup();
    const sent = await send_surprise(d, WS, JUDGE);
    const reviewer = await d.hash_id(JUDGE);
    const first = surprise_view_of(await surprise_of(store, WS, reviewer))!;
    expect(first).toMatchObject({ status: 'loading', progress: 0, of: 11, batch_id: sent.batch_id });
    await surprise_step(d, WS, JUDGE);
    expect(surprise_view_of(await surprise_of(store, WS, reviewer))!.progress).toBe(2);
    for (let i = 0; i < 4; i++) await surprise_step(d, WS, JUDGE);
    const ready = surprise_view_of(await surprise_of(store, WS, reviewer))!;
    expect(ready.status).toBe('ready');
    expect(ready.source).toEqual({ kafka: true, name: 'Apache Kafka', sandbox: 'kafka-sandbox' });
    const b = (await store.get<batch_record>(keys.batch(sent.batch_id)))!;
    const text = JSON.stringify(ready);
    for (const t of TRAY_LETTERS) expect(text).not.toContain(library_of(b.library).item(b.tray_map[t]).title);
    expect(text).not.toContain(b.decoy);
    expect(surprise_view_of(undefined)).toBeNull();
  });

  it('one at a time: asking again while it is pending returns the same drill', async () => {
    const { world, d } = setup();
    const b = await send_and_load(d);
    const again = await send_surprise(d, WS, JUDGE);
    expect(again.batch_id).toBe(b.batch_id);
    expect(world.repos.get(DRILL_REPO)!.prs).toHaveLength(3);
  });

  it('when all three are decided it is scored like any drill, and the next one can be sent', async () => {
    const { world, store, d } = setup();
    const b = await send_and_load(d);
    decide_all(world, b, DRILL_REPO, true);
    const after = (await surprise_check(d, WS, JUDGE))!;
    expect(after.revealed_at).toBeTruthy();
    expect(surprise_view_of(after)!.status).toBe('decided');
    const r = (await reveal(d, b.batch_id, JUDGE)) as open_reveal;
    expect(r.sealed).toBe(false);
    expect(r.trays.find((t) => t.tray === r.decoy_tray)!.verdict).toBe('caught');
    const team = (await store.get<team_record>(keys.team(WS)))!;
    expect(team.sittings.map((s) => s.batch_id)).toEqual([b.batch_id]);
    const next = await send_surprise(d, WS, JUDGE);
    expect(next.batch_id).not.toBe(b.batch_id);
    expect(is_pending(next)).toBe(true);
  });

  it('stays sealed and silent until all three are decided', async () => {
    const { world, d } = setup();
    const b = await send_and_load(d);
    act(world, DRILL_REPO, b.prs.A!, JUDGE, { decision: 'approve' });
    const still = (await surprise_check(d, WS, JUDGE))!;
    expect(still.revealed_at).toBeUndefined();
    expect(surprise_view_of(still)!.status).toBe('ready');
    const repo = world.repos.get(DRILL_REPO)!;
    const card = await card_view(d.store, d.bb, WS, DRILL_REPO, repo.uuid, b.prs.B!, JUDGE);
    expect(card.kind).toBe('deal');
  });

  it('with no volunteer author (a one-person workspace) the app opens the pull requests', async () => {
    const { d, used } = setup();
    await send_and_load(d);
    expect(used).toEqual([]);
  });

  it('with a volunteer author, they open in the volunteer\'s name', async () => {
    const { world, d, used } = setup();
    await toggle_author(d, WS, 'acc-vol');
    const b = await send_and_load(d);
    expect(b.status).toBe('ready');
    expect(new Set(used)).toEqual(new Set(['acc-vol']));
    expect(world.repos.get(DRILL_REPO)!.prs).toHaveLength(3);
  });

  it('the volunteer author is told why they get none', async () => {
    const { d } = setup();
    await toggle_author(d, WS, JUDGE);
    await expect(send_surprise(d, WS, JUDGE)).rejects.toThrow('drill author this fortnight');
  });

  it('counts as their drill for the fortnight: the daily job does not add another', async () => {
    const { world, d } = setup();
    world.users.set('acc-2', '{acc-2}');
    await set_dealing(d, WS, true);
    await send_and_load(d);
    expect(await deal_round(d, async () => [JUDGE, 'acc-2'], 10)).toBe(1);
    expect(world.repos.get(DRILL_REPO)!.prs).toHaveLength(6);
  });

  it('a failed one can be sent again', async () => {
    const { world, d } = setup();
    world.fail_on = (m, p) => m === 'POST' && p.endsWith('/pullrequests');
    const b = await send_and_load(d);
    expect(b.status).toBe('failed');
    expect(surprise_view_of(b)!.error).toContain('500');
    world.fail_on = undefined;
    const again = await send_and_load(d);
    expect(again.batch_id).not.toBe(b.batch_id);
    expect(again.status).toBe('ready');
  });

  it('from the library chosen on the drill page', async () => {
    const { world, d } = setup();
    const b = await send_and_load(d, JUDGE, 'commons-lang');
    expect(b.library).toBe('commons-lang');
    expect(world.repos.get('commons-lang-sandbox')!.prs).toHaveLength(3);
    expect(surprise_view_of(b)!.source.sandbox).toBe('commons-lang-sandbox');
  });

  it('the drill page keeps practice and surprise drills apart', async () => {
    const { store, d } = setup();
    const reviewer = await d.hash_id(JUDGE);
    const s = await send_surprise(d, WS, JUDGE);
    expect(await current_batch(store, WS, reviewer, 'practice')).toBeUndefined();
    const p = await start_sitting(d, WS, JUDGE, 'practice');
    expect(p.batch_id).not.toBe(s.batch_id);
    expect((await current_batch(store, WS, reviewer, 'practice'))!.batch_id).toBe(p.batch_id);
    expect((await current_batch(store, WS, reviewer, 'queue'))!.batch_id).toBe(s.batch_id);
    expect((await surprise_of(store, WS, reviewer))!.batch_id).toBe(s.batch_id);
  });

  it('nothing to step or check before one is sent', async () => {
    const { d } = setup();
    expect(await surprise_step(d, WS, JUDGE)).toBeUndefined();
    expect(await surprise_check(d, WS, JUDGE)).toBeUndefined();
  });
});
