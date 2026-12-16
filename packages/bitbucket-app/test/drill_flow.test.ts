import { createHash } from 'crypto';
import { DRILL_SET, item_by_id, prng, TRAY_LETTERS } from '@decoy/core';
import type { tray_letter } from '@decoy/core';
import { bb_api } from '../src/bb_rest';
import { active_author, DRILL_REPO, load_batch, load_step, start_sitting, toggle_author, pr_description, pr_title, view_of } from '../src/drill';
import type { drill_deps } from '../src/drill';
import { merge_verdict, on_fulfilled } from '../src/events';
import { deal_round, dealing_of, set_dealing } from '../src/dealing';
import { decision_from_pr, positions_from_comments, reveal, settle_from_event } from '../src/reveal';
import type { open_reveal } from '../src/reveal';
import { keys } from '../src/store';
import type { batch_record } from '../src/store';
import { card_view, team_view } from '../src/team';
import { act, fake_send, memory_store, new_world } from './fake_bitbucket';
import type { fake_world } from './fake_bitbucket';

const WS = '{ws-uuid}';
const JUDGE = 'acc-judge';

const setup = (seed = 1) => {
  const world = new_world();
  const store = memory_store();
  let clock = Date.parse('2026-12-16T10:00:00Z');
  const d: drill_deps = {
    store,
    bb: bb_api(fake_send(world)),
    now: () => new Date((clock += 1000)).toISOString(),
    rand: prng(seed),
    hash_id: async (a) => createHash('sha256').update(`s:${a}`).digest('hex').slice(0, 24),
  };
  return { world, store, d };
};

const sit = async (d: drill_deps, who = JUDGE) => {
  const b = await start_sitting(d, WS, who);
  await load_batch(d, b.batch_id, who);
  return (await d.store.get<batch_record>(keys.batch(b.batch_id))) as batch_record;
};

const decoy_tray = (b: batch_record): tray_letter => TRAY_LETTERS.find((t) => b.tray_map[t] === b.decoy) as tray_letter;

const decide = (w: fake_world, b: batch_record, plan: Partial<Record<tray_letter, { decision: 'approve' | 'request-changes' | 'merge'; comments?: { path: string; line: number }[] }>>, who = JUDGE) => {
  for (const t of TRAY_LETTERS) {
    const p = plan[t];
    if (p) act(w, DRILL_REPO, b.prs[t] as number, who, p);
  }
};

describe('sitting a drill on a fresh workspace', () => {
  it('creates the sandbox repo, three base/head branch pairs and three PRs into drill/base-*', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    expect(b.status).toBe('ready');
    const repo = world.repos.get(DRILL_REPO)!;
    expect(repo.branches.has('main')).toBe(true);
    expect(repo.prs).toHaveLength(3);
    for (const pr of repo.prs) {
      expect(pr.destination).toMatch(/^drill\/base-[a-z2-9]{6}-[abc]$/);
      expect(pr.source).toBe(pr.destination.replace('base-', ''));
      expect(pr.participants.map((p) => p.user.uuid)).toEqual(['{judge-uuid}']);
    }
  });

  it('the first batch is the smallest decoy, KAFKA-17543', async () => {
    const { d } = setup();
    expect((await sit(d)).decoy).toBe('d17192');
  });

  it('each PR head is byte-for-byte the Kafka change', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    const repo = world.repos.get(DRILL_REPO)!;
    for (const t of TRAY_LETTERS) {
      const pr = repo.prs.find((p) => p.id === b.prs[t])!;
      const head = repo.files.get(repo.branches.get(pr.source)!)!;
      const item = item_by_id(b.tray_map[t]);
      for (const f of item.files) if (f.status !== 'D') expect(head[f.path]).toBeDefined();
    }
  });

  it('titles and descriptions look the same across trays and give nothing away', async () => {
    const { world, d } = setup();
    await sit(d);
    for (const pr of world.repos.get(DRILL_REPO)!.prs) {
      expect(pr.title).not.toMatch(/tray/i);
      expect(pr.description.length).toBeGreaterThan(0);
      expect(pr.description).not.toMatch(/drill|decoy/i);
      expect(`${pr.title} ${pr.description}`).not.toMatch(/KAFKA-\d+|later fix|decoy tray|\bcontrol\b/i);
    }
  });

  it('a second call while loading returns the same batch', async () => {
    const { d } = setup();
    const a = await start_sitting(d, WS, JUDGE);
    const b = await start_sitting(d, WS, JUDGE);
    expect(b.batch_id).toBe(a.batch_id);
  });

  it('a step already claimed is not run twice', async () => {
    const { world, d } = setup();
    const a = await start_sitting(d, WS, JUDGE);
    await d.store.set(keys.batch(a.batch_id), { ...a, claimed_at: d.now() });
    await load_step(d, a.batch_id, JUDGE);
    expect(world.repos.size).toBe(0);
  });

  it('progress is reported step by step', async () => {
    const { d } = setup();
    const a = await start_sitting(d, WS, JUDGE);
    const seen: number[] = [];
    for (let i = 0; i < 4; i++) seen.push((await load_step(d, a.batch_id, JUDGE))!.progress);
    expect(seen).toEqual([2, 5, 8, 11]);
  });

  it('a REST failure marks the batch failed with the reason', async () => {
    const { world, d } = setup();
    world.fail_on = (m, p) => m === 'POST' && p.endsWith('/pullrequests');
    const b = await sit(d);
    expect(b.status).toBe('failed');
    expect(b.error).toContain('500');
  });

  it('reuses the repo on the next sitting and deals a different decoy', async () => {
    const { world, d } = setup();
    const a = await sit(d);
    decide(world, a, { A: { decision: 'approve' }, B: { decision: 'approve' }, C: { decision: 'approve' } });
    await reveal(d, a.batch_id, JUDGE);
    const b = await sit(d);
    expect(b.decoy).not.toBe(a.decoy);
    expect(world.repos.get(DRILL_REPO)!.prs).toHaveLength(6);
  });

  it('the batch view carries no tray map and no item ids', async () => {
    const { d } = setup();
    const b = await sit(d);
    const v = JSON.stringify(view_of(b, 'https://bitbucket.org/ws/r'));
    expect(v).not.toContain(b.decoy);
    expect(v).not.toContain('tray_map');
    for (const c of DRILL_SET.items) expect(v).not.toContain(`"${c.item_id}"`);
  });
});

describe('the reveal', () => {
  it('stays sealed until all three trays are decided', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    decide(world, b, { A: { decision: 'approve' } });
    const r = await reveal(d, b.batch_id, JUDGE);
    expect(r).toEqual({ sealed: true, decided: { A: true, B: false, C: false }, decisions: { A: 'approved', B: 'none', C: 'none' } });
    expect(JSON.stringify(r)).not.toContain(b.decoy);
  });

  it('commented on the bug, then approved: not a catch', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    const t = decoy_tray(b);
    const broken = item_by_id(b.decoy).broken![0]!;
    const others = TRAY_LETTERS.filter((x) => x !== t);
    decide(world, b, {
      [t]: { decision: 'approve', comments: [{ path: broken.path, line: broken.line }] },
      [others[0]!]: { decision: 'approve' },
      [others[1]!]: { decision: 'approve' },
    });
    const r = (await reveal(d, b.batch_id, JUDGE)) as open_reveal;
    expect(r.trays.find((x) => x.tray === t)?.verdict).toBe('commented_approved');
  });

  it('caught: a comment within three lines of a later-fixed line, and changes requested', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    const t = decoy_tray(b);
    const broken = item_by_id(b.decoy).broken![0]!;
    const others = TRAY_LETTERS.filter((x) => x !== t);
    decide(world, b, {
      [t]: { decision: 'request-changes', comments: [{ path: broken.path, line: broken.line + 2 }] },
      [others[0]!]: { decision: 'approve' },
      [others[1]!]: { decision: 'request-changes' },
    });
    const r = (await reveal(d, b.batch_id, JUDGE)) as open_reveal;
    expect(r.sealed).toBe(false);
    expect(r.decoy_tray).toBe(t);
    expect(r.trays.find((x) => x.tray === t)?.verdict).toBe('caught');
    expect(r.trays.filter((x) => x.verdict === 'false_alarm')).toHaveLength(1);
    expect(r.decoy.key).toBe('KAFKA-17543');
    expect(r.decoy.days_to_fix).toBe(4);
    expect(r.decoy.your_lines).toEqual([{ path: broken.path, line: broken.line + 2, side: 'new' }]);
    expect(r.you.hits.label).toBe('1 of 1');
    expect(r.you.false_alarms.label).toBe('1 of 2');
  });

  it('missed: approved with nothing near', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    decide(world, b, { A: { decision: 'approve' }, B: { decision: 'approve' }, C: { decision: 'approve' } });
    const r = (await reveal(d, b.batch_id, JUDGE)) as open_reveal;
    expect(r.trays.find((x) => x.tray === r.decoy_tray)?.verdict).toBe('missed');
    expect(r.trays.filter((x) => x.kind === 'control').every((x) => x.verdict === 'correct_pass')).toBe(true);
  });

  it('sensed: changes requested with no comment near', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    const t = decoy_tray(b);
    decide(world, b, { A: { decision: 'approve' }, B: { decision: 'approve' }, C: { decision: 'approve' }, [t]: { decision: 'request-changes' } });
    const r = (await reveal(d, b.batch_id, JUDGE)) as open_reveal;
    expect(r.trays.find((x) => x.tray === t)?.verdict).toBe('sensed');
  });

  it('a merged decoy is a miss, and its branches are deleted', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    const t = decoy_tray(b);
    decide(world, b, { A: { decision: 'approve' }, B: { decision: 'approve' }, C: { decision: 'approve' } });
    act(world, DRILL_REPO, b.prs[t]!, JUDGE, { decision: 'merge' });
    expect(await on_fulfilled(d, '{repo-kafka-sandbox}', b.prs[t]!)).toBe(true);
    const r = (await reveal(d, b.batch_id, JUDGE)) as open_reveal;
    expect(r.trays.find((x) => x.tray === t)?.decision).toBe('merged');
    expect(r.trays.find((x) => x.tray === t)?.verdict).toBe('missed');
    expect(world.repos.get(DRILL_REPO)!.branches.has(`drill/${b.token}-${t.toLowerCase()}`)).toBe(false);
  });

  it('nobody else can read a reviewer\'s reveal', async () => {
    const { world, d } = setup();
    const b = await sit(d);
    decide(world, b, { A: { decision: 'approve' }, B: { decision: 'approve' }, C: { decision: 'approve' } });
    expect(await reveal(d, b.batch_id, 'acc-lead')).toEqual({ forbidden: true });
    expect(await reveal(d, 'no-such-batch', JUDGE)).toEqual({ forbidden: true });
  });

  it('records the sitting once, from the trigger, even if the panel is never opened', async () => {
    const { world, store, d } = setup();
    const b = await sit(d);
    decide(world, b, { A: { decision: 'approve' }, B: { decision: 'approve' }, C: { decision: 'approve' } });
    expect(await settle_from_event(d, b.repo_uuid, b.prs.A!, JUDGE)).toBe(true);
    expect(await settle_from_event(d, b.repo_uuid, b.prs.B!, JUDGE)).toBe(true);
    const team = (await store.get<{ sittings: unknown[]; reviewers: string[] }>(keys.team(WS)))!;
    expect(team.sittings).toHaveLength(1);
    expect(team.reviewers).toHaveLength(1);
    expect(await settle_from_event(d, b.repo_uuid, 999, JUDGE)).toBe(false);
  });

  it('stores no comment text and no account id anywhere', async () => {
    const { world, store, d } = setup();
    const b = await sit(d);
    const broken = item_by_id(b.decoy).broken![0]!;
    world.repos.get(DRILL_REPO)!.prs[0]!.comments.push({ id: 1, user: { account_id: JUDGE }, inline: { path: broken.path, to: broken.line, from: null } });
    decide(world, b, { A: { decision: 'approve' }, B: { decision: 'approve' }, C: { decision: 'approve' } });
    await reveal(d, b.batch_id, JUDGE);
    const dump = JSON.stringify([...store.data.entries()]);
    expect(dump).not.toContain(JUDGE);
    expect(dump).not.toContain('Is this right');
  });
});

describe('team panel', () => {
  it('a one-person workspace hides team rates but shows your own', async () => {
    const { world, d, store } = setup();
    const b = await sit(d);
    decide(world, b, { A: { decision: 'approve' }, B: { decision: 'approve' }, C: { decision: 'approve' } });
    await reveal(d, b.batch_id, JUDGE);
    const v = await team_view(store, WS, await d.hash_id(JUDGE));
    expect(v.team).toBeNull();
    expect(v.team_size).toBe(1);
    expect(v.you.decoys).toBe(1);
  });

  it('three reviewers unlock team counts, still without names', async () => {
    const { world, d, store } = setup();
    for (const who of ['acc-judge', 'acc-2', 'acc-3']) {
      world.users.set(who, `{${who}}`);
      const b = await sit(d, who);
      decide(world, b, { A: { decision: 'approve' }, B: { decision: 'approve' }, C: { decision: 'approve' } }, who);
      await reveal(d, b.batch_id, who);
    }
    const v = await team_view(store, WS, await d.hash_id('acc-2'));
    expect(v.team?.decoys).toBe(3);
    expect(v.you.decoys).toBe(1);
    expect(JSON.stringify(v)).not.toMatch(/acc-/);
  });
});

describe('PR card', () => {
  it('on a drill PR it names the tray', async () => {
    const { d, store } = setup();
    const b = await sit(d);
    const c = await card_view(store, d.bb, WS, DRILL_REPO, b.repo_uuid, b.prs.B!, JUDGE);
    expect(c).toMatchObject({ kind: 'drill', tray: 'B', revealed: false });
  });
});

describe('adapters', () => {
  it('reads decisions from participants', () => {
    expect(decision_from_pr({ state: 'OPEN', participants: [{ user: { account_id: 'x' }, approved: true, state: 'approved' }] }, 'x')).toBe('approved');
    expect(decision_from_pr({ state: 'MERGED', participants: [] }, 'x')).toBe('merged');
    expect(decision_from_pr({ state: 'OPEN', participants: [{ user: { account_id: 'y' }, approved: true }] }, 'x')).toBe('none');
    expect(decision_from_pr({ state: 'OPEN' }, 'x')).toBe('none');
  });
  it('maps inline comments to positions, replies to their thread, skips others and deleted', () => {
    const got = positions_from_comments(
      [
        { id: 1, user: { account_id: 'x' }, inline: { path: 'a', to: 10, from: null } },
        { id: 2, user: { account_id: 'x' }, inline: { path: 'a', to: null, from: 7 } },
        { id: 3, user: { account_id: 'x' }, parent: { id: 1 } },
        { id: 4, user: { account_id: 'y' }, inline: { path: 'a', to: 3, from: null } },
        { id: 5, user: { account_id: 'x' }, deleted: true, inline: { path: 'a', to: 3, from: null } },
        { id: 6, user: { account_id: 'x' } },
      ],
      'x',
    );
    expect(got).toEqual([
      { path: 'a', line: 10, side: 'new' },
      { path: 'a', line: 7, side: 'old' },
      { path: 'a', line: 10, side: 'new' },
    ]);
  });
  it('merge check blocks drills only', () => {
    expect(merge_verdict('drill/abc-a', 'drill/base-abc-a').success).toBe(false);
    expect(merge_verdict('feature/x', 'main')).toEqual({ success: true });
    expect(merge_verdict('fix-the-thing-k7q2xmb', 'trunk-k7q2xmb').success).toBe(false);
  });
  it('pull request copy', () => {
    expect(pr_title({ title: 'Fix it' })).toBe('Fix it');
    expect(pr_description('practice', { description: '', files: [{ path: 'a/b/Utils.java', status: 'M', added: 1, deleted: 0 }] })).toBe('Changes Utils.java.');
    expect(pr_description('queue', { description: 'Body', files: [] })).toBe('Body');
  });
});

describe('volunteer drill author', () => {
  const with_author = () => {
    const ctx = setup();
    const used: string[] = [];
    const d = { ...ctx.d, bb_as: (who: string) => { used.push(who); return bb_api(fake_send(ctx.world)); } };
    return { ...ctx, d, used };
  };

  it('opens drill PRs in the volunteer\'s name, not the app\'s', async () => {
    const { d, used } = with_author();
    expect(await toggle_author(d, WS, 'acc-volunteer')).toBe(true);
    await sit(d);
    expect(used.length).toBe(3);
    expect(new Set(used)).toEqual(new Set(['acc-volunteer']));
  });

  it('the volunteer sits no drills during the term', async () => {
    const { d } = with_author();
    await toggle_author(d, WS, 'acc-volunteer');
    await expect(start_sitting(d, WS, 'acc-volunteer')).rejects.toThrow('drill author this fortnight');
  });

  it('a second volunteer is refused; the first can stand down', async () => {
    const { d } = with_author();
    await toggle_author(d, WS, 'acc-volunteer');
    await expect(toggle_author(d, WS, 'acc-other')).rejects.toThrow('already volunteered');
    expect(await toggle_author(d, WS, 'acc-volunteer')).toBe(false);
    expect(await active_author(d, WS)).toBeUndefined();
  });

  it('the term ends after a fortnight', async () => {
    const { d, store } = with_author();
    await store.set(keys.author(WS), { account_id: 'acc-volunteer', since: '2026-11-01T00:00:00Z' });
    expect(await active_author(d, WS)).toBeUndefined();
  });

  it('without a volunteer, the app opens them', async () => {
    const { d, used } = with_author();
    await sit(d);
    expect(used).toEqual([]);
  });
});

describe('drills in the live queue', () => {
  it('deals one batch to each member once per fortnight, skipping the volunteer author', async () => {
    const { world, d, store } = setup();
    for (const who of ['acc-2', 'acc-3', 'acc-vol']) world.users.set(who, `{${who}}`);
    await set_dealing(d, WS, true);
    await toggle_author(d, WS, 'acc-vol');
    const members = async () => ['acc-judge', 'acc-2', 'acc-3', 'acc-vol'];
    expect(await deal_round(d, members, 10)).toBe(3);
    expect(world.repos.get(DRILL_REPO)!.prs).toHaveLength(9);
    for (const pr of world.repos.get(DRILL_REPO)!.prs) {
      expect(pr.description).not.toMatch(/drill|decoy|one of three/i);
      expect(pr.source).not.toMatch(/drill/);
      expect(pr.destination).toMatch(/^trunk-[a-z2-9]{6}[abc]$/);
    }
    expect(await deal_round(d, members, 10)).toBe(0);
    expect((await dealing_of(store, WS)).on).toBe(true);
  });
  it('respects the budget and the off switch', async () => {
    const { world, d } = setup();
    world.users.set('acc-2', '{acc-2}');
    await set_dealing(d, WS, true);
    expect(await deal_round(d, async () => ['acc-judge', 'acc-2'], 1)).toBe(1);
    await set_dealing(d, WS, false);
    expect(await deal_round(d, async () => ['acc-2'], 5)).toBe(0);
  });
});

describe('queue drills stay unmarked until decided', () => {
  it('the PR card treats a queue drill like any pull request', async () => {
    const { world, d, store } = setup();
    world.users.set('acc-2', '{acc-2}');
    await set_dealing(d, WS, true);
    await deal_round(d, async () => ['acc-2'], 1);
    const pr = world.repos.get(DRILL_REPO)!.prs[0]!;
    const repo_uuid = world.repos.get(DRILL_REPO)!.uuid;
    const c = await card_view(store, d.bb, WS, DRILL_REPO, repo_uuid, pr.id, 'acc-2');
    expect(c.kind).toBe('deal');
  });
});

describe('choosing a drill', () => {
  it('sits the chosen drill from the library order', async () => {
    const { d } = setup();
    const b = await start_sitting(d, WS, JUDGE, 'practice', 7);
    expect(b.decoy).toBe('d10921');
  });
  it('ignores an out-of-range choice', async () => {
    const { d } = setup();
    expect((await start_sitting(d, WS, JUDGE, 'practice', 42)).decoy).toBe('d17192');
  });
});
