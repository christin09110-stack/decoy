<script lang="ts">
  import { onMount } from 'svelte';
  import { call, theme } from './api';

  type gauge = { count: number; of: number; label: string };
  type row = { key: string; summary: string; introduced_by_pr: number; fixed_by_pr: number | null; fixed_on: string; approvals: number; lines_that_broke: number; comment_near_lines: boolean; field: string };
  type page = {
    history: row[];
    agents: { agents: { agent: string; decoys: number; hits: gauge; false_alarms: gauge }[]; all: { decoys: number; hits: gauge; false_alarms: gauge } };
    humans: { decoys: number; hits: gauge; false_alarms: gauge } | null;
    loaded: { project: string; at: string } | null;
    mcp_url: string;
    bench: { agent: string; sittings: number; hits: number; false_alarms: number; controls: number; runs: number; drills: number };
    drills: number;
  };

  let data = $state<page | null>(null);
  let error = $state<string | null>(null);
  let busy = $state(false);
  let filter = $state<'all' | 'missed'>('missed');
  const rows = $derived(data ? data.history.filter((r) => filter === 'all' || !r.comment_near_lines) : []);
  const missed = $derived(data ? data.history.filter((r) => !r.comment_near_lines).length : 0);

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
    try {
      const r = await call<{ page: page }>('load_history');
      data = r.page;
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  };
</script>

<main class="mx-auto max-w-room px-5 pb-16 pt-8 sm:px-8">
  {#if data}
    <p class="eyebrow">Kafka review history</p>
    <h1 class="mt-2 max-w-measure font-display text-headline font-semibold" style="font-stretch: 94%">
      <span class="text-threat">{missed} of {data.history.length}</span> approved changes that later needed a fix had no comment on the lines that broke.
    </h1>
    <p class="mt-4 max-w-measure text-lead text-muted">
      Each row is an Apache Kafka bug, traced back to the reviewed pull request that introduced it. Load them into this site as
      work items and the <strong class="font-semibold text-ink">Slipped past review</strong> field says what review did; search it with JQL.
    </p>
    <div class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
      <button class="btn-primary" onclick={load} disabled={busy}>{busy ? 'Loading the bugs…' : data.loaded ? 'Load again' : 'Load the Kafka bugs'}</button>
      <p class="text-small text-muted">
        {#if data.loaded}In project {data.loaded.project}. Try <code class="font-mono">"Slipped past review.Outcome" = missed</code>.{:else}Creates project KRH with {data.history.length} work items. About 20 seconds.{/if}
      </p>
    </div>
    {#if error}<p class="mt-4 max-w-measure border-l-2 border-threat pl-3 text-small" role="alert">{error}</p>{/if}

    <section class="mt-12" aria-labelledby="sat-h">
      <h2 id="sat-h" class="font-display text-title font-semibold">Who has sat the drills</h2>
      <p class="mt-2 max-w-measure text-muted">The same {data.drills} drills, scored the same way, whether a person sits them in Bitbucket or a coding agent sits them over MCP.</p>
      <table class="mt-4 w-full max-w-3xl border-y border-rule text-left">
        <thead><tr class="text-small text-muted"><th class="py-2 pr-4 font-medium">Sat by</th><th class="py-2 pr-4 font-medium">Decoys</th><th class="py-2 pr-4 font-medium">Hits</th><th class="py-2 font-medium">False alarms</th></tr></thead>
        <tbody class="[font-variant-numeric:tabular-nums]">
          <tr class="border-t border-rule"><td class="py-2 pr-4">People (Bitbucket)</td>
            {#if data.humans}<td class="pr-4">{data.humans.decoys}</td><td class="pr-4">{data.humans.hits.label}</td><td>{data.humans.false_alarms.label}</td>
            {:else}<td colspan="3" class="text-small text-muted">Appears once the Bitbucket app sends its team counts.</td>{/if}
          </tr>
          <tr class="border-t border-rule"><td class="py-2 pr-4">{data.bench.agent} <span class="text-small text-muted">(every drill, {data.bench.runs} runs)</span></td><td class="pr-4">{data.bench.sittings}</td><td class="pr-4">{data.bench.hits} of {data.bench.sittings}</td><td>{data.bench.false_alarms} of {data.bench.controls}</td></tr>
          {#each data.agents.agents as a (a.agent)}
            <tr class="border-t border-rule"><td class="py-2 pr-4 font-mono text-small">{a.agent}</td><td class="pr-4">{a.decoys}</td><td class="pr-4">{a.hits.label}</td><td>{a.false_alarms.label}</td></tr>
          {/each}
        </tbody>
      </table>
      <p class="mt-3 max-w-measure text-small text-muted">
        Agents connect at <code class="break-all font-mono">{data.mcp_url}</code> and use list-drills, sit-drill, submit-review and reveal.
      </p>
    </section>

    <section class="mt-12" aria-labelledby="hist-h">
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="hist-h" class="font-display text-title font-semibold">The {data.history.length} measured bugs</h2>
        <div class="flex gap-2" role="group" aria-label="Show">
          <button class="btn-quiet {filter === 'missed' ? '!border-cobalt' : ''}" aria-pressed={filter === 'missed'} onclick={() => (filter = 'missed')}>No comment ({missed})</button>
          <button class="btn-quiet {filter === 'all' ? '!border-cobalt' : ''}" aria-pressed={filter === 'all'} onclick={() => (filter = 'all')}>All {data.history.length}</button>
        </div>
      </div>
      <ul class="mt-4 divide-y divide-rule border-y border-rule">
        {#each rows as r (r.key)}
          <li class="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
            <a class="font-mono text-small" href="https://issues.apache.org/jira/browse/{r.key}" target="_blank" rel="noreferrer">{r.key}</a>
            <div>
              <p class="font-medium">{r.summary}</p>
              <p class="mt-0.5 text-small {r.comment_near_lines ? 'text-muted' : 'text-threat'}">{r.field}</p>
            </div>
          </li>
        {/each}
      </ul>
      <p class="mt-3 max-w-measure text-small text-muted">Measured on public GitHub reviews with a rule written before any review was read; a reviewer comment within three lines counts, typo nits included.</p>
    </section>
  {:else if error}
    <p class="border-l-2 border-threat pl-3" role="alert">{error}</p>
  {:else}
    <p class="text-muted">Opening…</p>
  {/if}
</main>
