<script lang="ts">
  import { onMount } from 'svelte';
  import { call, open_in_jira, theme } from './api';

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

  let data = $state<page | null>(null);
  let error = $state<string | null>(null);
  let busy = $state(false);
  let done = $state<loaded | null>(null);
  let filter = $state<'missed' | 'all'>('missed');
  const missed = $derived(data ? data.history.filter((r) => !r.comment_near_lines).length : 0);
  const rows = $derived(data ? data.history.filter((r) => filter === 'all' || !r.comment_near_lines) : []);
  const jql = $derived(data?.loaded ? `/issues/?jql=${encodeURIComponent(`project = ${data.loaded.project} AND "Slipped past review.Outcome" = missed`)}` : '');

  onMount(async () => {
    await theme();
    try {
      data = await call<page>('page');
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  });

  const load = async () => {
    busy = true;
    done = null;
    try {
      const r = await call<loaded>('load_history');
      data = r.page;
      done = r;
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  };
</script>

<main class="mx-auto max-w-page px-4 pb-12 pt-6 sm:px-6">
  <h1 class="text-xl font-semibold">Kafka review history</h1>
  {#if data}
    <p class="mt-2 max-w-copy text-md text-subtle">
      <strong class="text-text">{missed} of {data.history.length}</strong> approved Apache Kafka changes that later needed a bug fix had no review comment near the code that broke.
    </p>

    {#if done || data.loaded}
      <div class="mt-4 flex max-w-copy gap-3 rounded bg-success-bg p-4" role="status">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" class="mt-0.5 shrink-0 text-success-icon"><circle cx="8" cy="8" r="7" fill="currentColor" /><path d="M5 8.2l2 2 4-4.4" stroke="var(--ds-surface)" stroke-width="1.6" fill="none" stroke-linecap="round" /></svg>
        <div>
          <p class="font-semibold">{data.history.length} bugs are in project {data.loaded?.project ?? done?.project}, {missed} with no comment on the broken lines</p>
          <p class="mt-1 text-subtle">Each has a <strong class="text-text">Slipped past review</strong> field. Search it with <code class="font-mono text-sm">"Slipped past review.Outcome" = missed</code>.</p>
          <a class="mt-2 inline-block font-medium" href={jql} target="_top" onclick={(e) => open_in_jira(jql, e)}>Open the {missed} in Jira →</a>
        </div>
      </div>
    {:else}
      <div class="mt-5">
        <button class="btn-primary h-10 px-4 text-md" onclick={load} disabled={busy}>{busy ? 'Adding the bugs…' : `Add the ${data.history.length} bugs to Jira`}</button>
        <p class="mt-2 text-sm text-subtlest">Creates project KRH with one work item per bug. Takes about 20 seconds.</p>
      </div>
    {/if}
    {#if error}<p class="mt-3 max-w-copy rounded bg-danger-bg p-3 text-danger-text" role="alert">{error}</p>{/if}

    <section class="mt-8" aria-labelledby="list-h">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 id="list-h" class="text-md font-semibold">The {data.history.length} bugs</h2>
        <div class="inline-flex rounded bg-neutral p-0.5" role="group" aria-label="Show">
          <button class="btn h-7 px-3 {filter === 'missed' ? 'bg-surface text-text shadow-sm' : 'text-subtle'}" aria-pressed={filter === 'missed'} onclick={() => (filter = 'missed')}>No comment ({missed})</button>
          <button class="btn h-7 px-3 {filter === 'all' ? 'bg-surface text-text shadow-sm' : 'text-subtle'}" aria-pressed={filter === 'all'} onclick={() => (filter = 'all')}>All {data.history.length}</button>
        </div>
      </div>
      <table class="card mt-3 w-full text-left">
        <thead class="border-b border-border text-sm text-subtle">
          <tr><th class="px-4 py-2 font-semibold">Bug</th><th class="px-4 py-2 font-semibold">Summary</th><th class="hidden px-4 py-2 font-semibold sm:table-cell">Review</th></tr>
        </thead>
        <tbody>
          {#each rows as r (r.key)}
            <tr class="border-b border-border last:border-0 align-top">
              <td class="whitespace-nowrap px-4 py-2"><a href="https://issues.apache.org/jira/browse/{r.key}" target="_blank" rel="noreferrer">{r.key}</a></td>
              <td class="px-4 py-2">{r.summary}<span class="mt-1 block text-sm text-subtle sm:hidden">{r.comment_near_lines ? 'Commented near the bug' : 'No comment near the bug'}</span></td>
              <td class="hidden whitespace-nowrap px-4 py-2 sm:table-cell">
                {#if r.comment_near_lines}<span class="lozenge bg-neutral text-subtle">Commented</span>{:else}<span class="lozenge bg-danger-bg text-danger-text">No comment</span>{/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p class="mt-2 text-sm text-subtlest">Measured on public GitHub reviews with a rule fixed before any review was read. Any comment within three lines counts, typo notes included.</p>
    </section>

    <section class="mt-8 max-w-copy" aria-labelledby="agents-h">
      <h2 id="agents-h" class="text-md font-semibold">Coding agents</h2>
      <p class="mt-1 text-subtle">
        Agents can sit the same review drills through this app's MCP server (<code class="break-all font-mono text-sm">{data.mcp_url}</code>) once an admin turns on
        tools under Connected apps → Decoy for Jira.
        {#if data.agents.agents.length > 0}So far: {data.agents.agents.map((a) => `${a.agent} caught ${a.hits.label}`).join('; ')}.{/if}
      </p>
    </section>
  {:else if error}
    <p class="mt-3 max-w-copy rounded bg-danger-bg p-3 text-danger-text" role="alert">{error}</p>
  {:else}
    <div class="mt-4 space-y-3" aria-busy="true" aria-label="Loading"><div class="skeleton h-5 w-2/3"></div><div class="skeleton h-10 w-56"></div></div>
  {/if}
</main>
