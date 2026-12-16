<script lang="ts">
  import type { team_view } from '../lib/api';

  let { team }: { team: team_view } = $props();
  const thirds = [
    { key: 'first', label: 'Bug in the first third of the files' },
    { key: 'middle', label: 'Bug in the middle third' },
    { key: 'last', label: 'Bug in the last third' },
  ] as const;
  const people = $derived(Math.min(team.team_size, team.min_team));
</script>

<section aria-labelledby="team-h">
  <h1 id="team-h" class="text-2xl font-semibold">Your team's review drills</h1>
  {#if team.team}
    <div class="mt-5 grid gap-4 sm:grid-cols-2">
      <div class="card p-5">
        <p class="text-subtle">Bugs caught this quarter</p>
        <p class="mt-1 text-[40px] font-semibold leading-[44px]">{team.team.hits.count} <span class="text-xl font-normal text-subtle">of {team.team.hits.of}</span></p>
      </div>
      <div class="card p-5">
        <p class="text-subtle">Clean pull requests flagged by mistake</p>
        <p class="mt-1 text-[40px] font-semibold leading-[44px]">{team.team.false_alarms.count} <span class="text-xl font-normal text-subtle">of {team.team.false_alarms.of}</span></p>
      </div>
    </div>
    {#if team.team.decoys >= 6}
      <table class="card mt-4 w-full text-left">
        <caption class="sr-only">Catches by where the bug sat in the diff</caption>
        <tbody>
          {#each thirds as t (t.key)}
            {@const p = team.team.positions[t.key]}
            <tr class="border-b border-border last:border-0"><th class="px-4 py-2 font-normal text-subtle" scope="row">{t.label}</th><td class="px-4 py-2 text-right">{p.sat === 0 ? 'no drills yet' : `caught ${p.caught} of ${p.sat}`}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
    <p class="mt-3 text-subtle">These are team totals. Decoy keeps no names, and nobody can see another person's results.</p>
  {:else}
    <div class="card mt-5 p-5">
      <h2 class="text-md font-semibold">No team results yet</h2>
      <p class="mt-1 max-w-copy text-subtle">Team totals appear once three people have finished a drill. Until then, each person sees only their own result.</p>
      <div class="mt-4 flex items-center gap-3">
        <div class="flex gap-1.5" aria-hidden="true">
          {#each [0, 1, 2] as i (i)}<span class="h-2.5 w-10 rounded-full {i < people ? 'bg-brand' : 'bg-neutral'}"></span>{/each}
        </div>
        <p class="font-medium">{people} of {team.min_team} people have finished a drill</p>
      </div>
    </div>
  {/if}
  {#if team.you.decoys > 0}
    <div class="card mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1 p-4">
      <p class="font-semibold">Your drills</p>
      <p>Bugs caught: <strong>{team.you.hits.count} of {team.you.hits.of}</strong></p>
      <p>False alarms: <strong>{team.you.false_alarms.count} of {team.you.false_alarms.of}</strong> clean pull requests</p>
    </div>
  {/if}
</section>
