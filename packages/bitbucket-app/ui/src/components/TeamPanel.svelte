<script lang="ts">
  import type { team_view } from '../lib/api';
  import Gauges from './Gauges.svelte';
  import PositionStrip from './PositionStrip.svelte';

  let { team, standalone = false, show_you = true }: { team: team_view; standalone?: boolean; show_you?: boolean } = $props();
</script>

<section class="{standalone ? '' : 'mt-14 border-t border-rule pt-8'}" aria-labelledby="team-h">
  <h2 id="team-h" class="font-display text-title font-semibold">{standalone ? 'Drills in this workspace' : 'Your team'}</h2>
  {#if team.team}
    <p class="mt-2 max-w-measure text-muted">
      This quarter your team caught {team.team.hits.count} of {team.team.hits.of} decoys and flagged {team.team.false_alarms.count}
      of {team.team.false_alarms.of} clean changes. No names are kept or shown.
    </p>
    <Gauges title="Team" gauges={team.team} decoys={team.team.decoys} />
    <PositionStrip positions={team.team.positions} />
  {:else}
    <p class="mt-2 max-w-measure text-muted">
      {team.team_size <= 1 ? 'Your team is you. Results still count.' : team.hidden_reason}
      Team counts appear once {team.min_team} people have sat drills; until then each reviewer sees only their own.
    </p>
  {/if}
  {#if show_you && team.you.decoys > 0}
    <Gauges title="You" gauges={team.you} decoys={team.you.decoys} note={!team.team} />
  {/if}
  {#if !team.team}<PositionStrip positions={team.you.positions} />{/if}
  {#if team.agents}
    <p class="mt-8 max-w-measure text-small text-muted">
      <span class="eyebrow mr-2">Agents</span>{team.agents.agent} sat every drill {team.agents.runs} times, told as you are that one tray in three
      was later fixed: it caught {team.agents.hits} of {team.agents.sittings} decoys and flagged {team.agents.false_alarms} of {team.agents.controls} clean changes.
    </p>
  {/if}
</section>
