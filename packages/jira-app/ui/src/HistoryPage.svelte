<script lang="ts">
  import { onMount } from 'svelte';
  import { call, fixture, open_in_jira, theme } from './api';
  import history_json from '../../../core/library/kafka_history.json';
  import { recall, remember } from '../../../bitbucket-app/ui/src/lib/cache';

  type row = { key: string; summary: string; introduced_by_pr: number; fixed_by_pr: number | null; fixed_on: string; approvals: number; lines_that_broke: number; comment_near_lines: boolean; field: string };
  type page = {
    history: row[];
    agents: { agents: { agent: string; decoys: number; hits: { label: string }; false_alarms: { label: string } }[] };
    loaded: { project: string; at: string } | null;
    mcp_url: string;
    drills: number;
    bench: { agent: string; sittings: number; hits: number; false_alarms: number; controls: number; runs: number };
  };
  type loaded = { page: page; created?: number; already?: number; project?: string };

  type history_row = Omit<row, 'field'>;
  const field_of = (r: history_row) =>
    `${r.comment_near_lines ? 'Commented, shipped anyway' : 'Missed'}: PR #${r.introduced_by_pr}, ${r.approvals} approval${r.approvals === 1 ? '' : 's'}`;
  // Everything but the project status ships with the page, so it paints before the backend answers.
  const bundled: page = {
    history: (history_json as { rows: history_row[] }).rows.map((r) => ({ ...r, field: field_of(r) })),
    agents: { agents: [] },
    loaded: null,
    mcp_url: '',
    drills: 9,
    bench: { agent: 'Claude Code', sittings: 0, hits: 0, false_alarms: 0, controls: 0, runs: 0 },
  };
  let data = $state<page | null>(bundled);
  let live = $state(false);
  let error = $state<string | null>(null);
  let busy = $state(false);
  let done = $state<loaded | null>(null);
  let filter = $state<'missed' | 'all'>('missed');
  let confirming = $state(false);
  let show_all = $state(false);
  const missed = $derived(data ? data.history.filter((r) => !r.comment_near_lines).length : 0);
  const matching = $derived(data ? data.history.filter((r) => filter === 'all' || !r.comment_near_lines) : []);
  const rows = $derived(show_all ? matching : matching.slice(0, 10));
  const jql = $derived(data?.loaded ? `/issues/?jql=${encodeURIComponent(`project = ${data.loaded.project} AND "Slipped past review.Outcome" = missed`)}` : '');

  onMount(async () => {
    void theme();
    // The last page this person saw paints at once; the live one replaces it.
    if (!fixture) data = recall<page>('jira-page') ?? bundled;
    live = data !== bundled;
    try {
      data = await call<page>('page');
      live = true;
      if (!fixture) remember('jira-page', data);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  });

  const load = async () => {
    confirming = false;
    busy = true;
    done = null;
    try {
      const r = await call<loaded>('load_history');
      data = r.page;
      done = r;
      if (!fixture) remember('jira-page', data);
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  };
</script>

<main class="mx-auto max-w-page px-4 pb-12 pt-6 sm:px-6">
  {#if data}
    <h1 class="text-2xl font-semibold">Which reviews let bugs through?</h1>
    <div class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-6">
      <p class="text-[48px] font-semibold leading-[52px]">{missed} <span class="text-2xl font-normal text-subtle">of {data.history.length}</span></p>
      <div class="min-w-0 max-w-copy pb-1 sm:flex-1">
        <p class="text-md">approved Apache Kafka changes that later needed a bug fix had no review comment near the code that broke.</p>
        <div class="mt-2 flex h-2 overflow-hidden rounded-full bg-neutral" aria-hidden="true">
          <div class="bg-lit-border" style="width: {(100 * missed) / data.history.length}%"></div>
        </div>
      </div>
    </div>
    <p class="mt-5 max-w-copy text-subtle">Bring these bugs into Jira as work items, each saying what review did on the lines that broke, and query them like any other field.</p>

    {#if done || data.loaded}
      <div class="mt-4 flex gap-3 rounded bg-success-bg p-4" role="status">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" class="mt-0.5 shrink-0 text-success-icon"><circle cx="8" cy="8" r="7" fill="currentColor" /><path d="M5 8.2l2 2 4-4.4" stroke="var(--ds-surface)" stroke-width="1.6" fill="none" stroke-linecap="round" /></svg>
        <div>
          <p class="font-semibold">{data.history.length} bugs are in project {data.loaded?.project ?? done?.project}, {missed} with no comment on the broken lines</p>
          <p class="mt-1">Each one has a Slipped past review field you can search and filter on.</p>
          <a class="btn-primary mt-3 no-underline hover:no-underline" href={jql} target="_top" onclick={(e) => open_in_jira(jql, e)}>Open the {missed} in Jira</a>
        </div>
      </div>
    {:else if confirming}
      <div class="mt-4 rounded bg-warning-bg p-4" role="alertdialog" aria-labelledby="confirm-h">
        <p id="confirm-h" class="font-semibold">Create project KRH with {data.history.length} work items?</p>
        <p class="mt-1">One work item per Kafka bug, each with the Slipped past review field. You can delete the project afterwards like any other.</p>
        <div class="mt-3 flex gap-2">
          <button class="btn-primary" onclick={load} disabled={busy}>Create project</button>
          <button class="btn-subtle" onclick={() => (confirming = false)}>Cancel</button>
        </div>
      </div>
    {:else if !live}
      <div class="mt-4" aria-busy="true" aria-label="Checking whether the bugs are already in Jira"><div class="skeleton h-10 w-56"></div></div>
    {:else}
      <div class="mt-4">
        <button class="btn-primary h-10 px-4 text-md" onclick={() => (confirming = true)} disabled={busy}>{busy ? 'Adding the bugs…' : `Add the ${data.history.length} bugs to Jira`}</button>
      </div>
    {/if}
    {#if error}<p class="mt-3 rounded bg-danger-bg p-3 text-danger-text" role="alert">{error}</p>{/if}

    <section class="mt-10" aria-labelledby="list-h">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 id="list-h" class="text-md font-semibold">The bugs</h2>
        <div class="inline-flex rounded bg-neutral p-0.5" role="group" aria-label="Show">
          <button class="btn h-7 px-3 {filter === 'missed' ? 'bg-surface text-text shadow-sm' : 'text-subtle'}" aria-pressed={filter === 'missed'} onclick={() => (filter = 'missed')}>No comment ({missed})</button>
          <button class="btn h-7 px-3 {filter === 'all' ? 'bg-surface text-text shadow-sm' : 'text-subtle'}" aria-pressed={filter === 'all'} onclick={() => (filter = 'all')}>All {data.history.length}</button>
        </div>
      </div>
      <ul class="card mt-3 divide-y divide-[color:var(--ds-border)]">
        {#each rows as r (r.key)}
          <li class="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-1 px-4 py-2.5 sm:grid-cols-[7rem_1fr_auto]">
            <a class="col-start-1 row-start-1" href="https://issues.apache.org/jira/browse/{r.key}" target="_blank" rel="noreferrer">{r.key}</a>
            <span class="col-span-2 col-start-1 row-start-2 min-w-0 break-words sm:col-span-1 sm:col-start-2 sm:row-start-1">{r.summary}</span>
            <span class="col-start-2 row-start-1 justify-self-end sm:col-start-3">{#if r.comment_near_lines}<span class="lozenge bg-neutral text-subtle">Commented</span>{:else}<span class="lozenge bg-lit-bg text-lit-text">No comment</span>{/if}</span>
          </li>
        {/each}
      </ul>
      {#if matching.length > 10}
        <button class="btn-subtle mt-2" onclick={() => (show_all = !show_all)}>{show_all ? 'Show fewer' : `Show all ${matching.length}`}</button>
      {/if}
    </section>

    <details class="mt-10 border-t border-border pt-4">
      <summary class="cursor-pointer font-medium">How it works</summary>
      <ul class="mt-3 max-w-copy list-disc space-y-2 pl-5 text-subtle">
        <li>Each bug was traced back to the reviewed pull request that introduced it, using a rule fixed before any review was read. A review comment within three lines of the code that later broke counts, typo notes included.</li>
        <li>Of the 18 changes that did get a comment there, only 4 comments were about the defect (one reader's judgement, made after the count).</li>
        <li>It isn't only Kafka: the same pre-registered check finds 14 of 20 on Apache Flink and 83 of 130 on Apache Spark.</li>
        <li>To search the field yourself: <code class="font-mono text-sm">"Slipped past review.Outcome" = missed</code> (or <code class="font-mono text-sm">= commented</code>).</li>
        <li>Coding agents can sit Decoy's review drills through this app's MCP server once an org admin turns on tools under Connected apps → Decoy for Jira. Ask Rovo's Drill coach about any bug on this page.</li>
      </ul>
    </details>
  {:else if error}
    <p class="max-w-copy rounded bg-danger-bg p-3 text-danger-text" role="alert">{error}</p>
  {:else}
    <div class="space-y-3" aria-busy="true" aria-label="Loading"><div class="skeleton h-6 w-1/2"></div><div class="skeleton h-12 w-40"></div><div class="skeleton h-10 w-56"></div></div>
  {/if}
</main>
