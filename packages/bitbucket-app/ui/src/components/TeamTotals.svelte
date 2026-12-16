<script lang="ts">
  import type { team_view } from '../lib/api';
  import { plural } from '../lib/format';

  let { team }: { team: team_view } = $props();
  const thirds = [
    { key: 'first', label: 'Bug in the first third of the files' },
    { key: 'middle', label: 'Middle third' },
    { key: 'last', label: 'Last third' },
  ] as const;
</script>

<section class="mt-10" aria-labelledby="team-h">
  <h2 id="team-h" class="text-md font-semibold">Team results</h2>
  {#if team.team}
    <p class="mt-2 max-w-copy">
      This quarter your team caught <strong>{team.team.hits.count} of {team.team.hits.of}</strong> bugs and flagged
      <strong>{team.team.false_alarms.count} of {team.team.false_alarms.of}</strong> clean pull requests by mistake.
    </p>
    {#if team.team.decoys >= 6}
      <table class="card mt-4 w-full max-w-copy text-left">
        <caption class="sr-only">Catches by where the bug sat in the diff</caption>
        <tbody>
          {#each thirds as t (t.key)}
            {@const p = team.team.positions[t.key]}
            <tr class="border-b border-border last:border-0"><th class="px-4 py-2 font-normal text-subtle" scope="row">{t.label}</th><td class="px-4 py-2 text-right">{p.sat === 0 ? 'no drills yet' : `caught ${p.caught} of ${p.sat}`}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
    <p class="mt-2 text-sm text-subtlest">Totals only. Decoy keeps no names, and nobody can see another person's results.</p>
  {:else}
    <p class="mt-2 max-w-copy text-subtle">
      Team totals appear once three people have finished a drill{team.team_size > 0 ? ` (so far: ${plural(team.team_size, 'person', 'people')})` : ''}. Until then, each person sees only their own result. Nobody ever sees another person's.
    </p>
  {/if}
</section>
