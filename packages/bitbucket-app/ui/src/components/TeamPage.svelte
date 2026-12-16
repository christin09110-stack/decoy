<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '../lib/api';
  import type { team_view } from '../lib/api';
  import { plural } from '../lib/format';
  import SectionMessage from './SectionMessage.svelte';

  let team = $state<team_view | null>(null);
  let error = $state<string | null>(null);
  onMount(async () => {
    try {
      team = await api.team();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  });
  const thirds = [
    { key: 'first', label: 'Bug in the first third of the files' },
    { key: 'middle', label: 'Middle third' },
    { key: 'last', label: 'Last third' },
  ] as const;
</script>

<main class="mx-auto max-w-page px-4 pb-12 pt-6 sm:px-6">
  <h1 class="text-xl font-semibold">Review drills</h1>
  {#if team}
    {#if team.team}
      <p class="mt-2 text-md">
        This quarter your team caught <strong>{team.team.hits.count} of {team.team.hits.of}</strong> bugs and flagged
        <strong>{team.team.false_alarms.count} of {team.team.false_alarms.of}</strong> clean pull requests by mistake.
      </p>
      {#if team.team.decoys >= 6}
        <table class="card mt-6 w-full max-w-copy text-left">
          <caption class="sr-only">Catches by where the bug sat in the diff</caption>
          <tbody>
            {#each thirds as t (t.key)}
              {@const p = team.team.positions[t.key]}
              <tr class="border-b border-border last:border-0"><th class="px-4 py-2 font-normal text-subtle" scope="row">{t.label}</th><td class="px-4 py-2 text-right">{p.sat === 0 ? 'no drills yet' : `caught ${p.caught} of ${p.sat}`}</td></tr>
            {/each}
          </tbody>
        </table>
      {/if}
      <p class="mt-4 text-sm text-subtlest">Totals only. Decoy keeps no names, and nobody can see another person's results.</p>
    {:else}
      <div class="mt-4 max-w-copy">
        <SectionMessage title="Team results appear when three people have finished a drill">
          <p>{team.team_size === 0 ? 'Nobody has finished one yet.' : `So far: ${plural(team.team_size, 'person', 'people')}.`} Until then, each person sees only their own result.</p>
        </SectionMessage>
      </div>
    {/if}
    {#if team.you.decoys > 0}
      <p class="mt-6 text-subtle">You: caught {team.you.hits.count} of {team.you.hits.of}, {plural(team.you.false_alarms.count, 'false alarm')} in {team.you.false_alarms.of} clean pull requests.</p>
    {/if}
    <p class="mt-6 text-sm text-subtle">To sit a drill, open any repository and choose <strong>Decoy</strong> in its sidebar.</p>
  {:else if error}
    <div class="mt-4 max-w-copy"><SectionMessage appearance="error" title="Couldn't load the team results"><p>{error}</p></SectionMessage></div>
  {:else}
    <div class="mt-4 space-y-3" aria-busy="true" aria-label="Loading"><div class="skeleton h-5 w-2/3"></div><div class="skeleton h-5 w-1/2"></div></div>
  {/if}
</main>
