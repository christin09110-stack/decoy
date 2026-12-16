<script lang="ts">
  import type { card_view } from '../lib/api';
  import { basename, plural } from '../lib/format';

  let { card }: { card: card_view } = $props();
</script>

{#if card.kind === 'drill'}
  <p class="eyebrow">Decoy drill · Tray {card.tray}</p>
  <p class="mt-1 text-small">
    {card.revealed ? 'Revealed. Open the Decoy panel on this pull request to see the result.' : 'Read every file. Decide all three trays, then open the Decoy panel.'}
  </p>
{:else}
  <p class="eyebrow">Your hand</p>
  {#if card.mine && card.files.length > 1}
    <p class="mt-1 text-body">
      Start at <span class="font-mono text-small font-medium">{basename(card.mine.start)}</span>
      <span class="whitespace-nowrap text-small text-muted [font-variant-numeric:tabular-nums]">(file {card.mine.start_index} of {card.files.length})</span>
    </p>
    <p class="mt-1 text-small text-muted">
      Each of the {card.reviewers} reviewers starts somewhere else, so every file is read early by someone.
      {card.weighted ? 'Dealt tail first: your team catches less in the last files of a diff.' : ''}
    </p>
  {:else if card.files.length <= 1}
    <p class="mt-1 text-small text-muted">One file. Nothing to deal.</p>
  {:else}
    <p class="mt-1 text-small text-muted">You are not a reviewer here. {plural(card.reviewers, 'reviewer')} {card.reviewers === 1 ? 'has' : 'have'} hands.</p>
  {/if}
  {#if card.unplayed.length > 0 && card.files.length > 1}
    <p class="mt-3 eyebrow">Unplayed: no comment yet</p>
    <ul class="mt-1 space-y-0.5 font-mono text-small">
      {#each card.unplayed.slice(0, 8) as f (f)}<li class="truncate" title={f}>{basename(f)}</li>{/each}
      {#if card.unplayed.length > 8}<li class="text-muted">and {card.unplayed.length - 8} more</li>{/if}
    </ul>
  {/if}
{/if}
