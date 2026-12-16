<script lang="ts">
  import type { card_view } from '../lib/api';
  import { basename } from '../lib/format';

  let { card }: { card: card_view } = $props();
</script>

{#if card.kind === 'drill'}
  <p class="text-sm text-subtle">{card.revealed ? 'Your drill result is in the Decoy panel on this pull request.' : 'Part of your review drill. Read every file before you decide.'}</p>
{:else if card.files.length <= 1}
  <p class="text-sm text-subtle">One file changed, so there's nothing to split up.</p>
{:else}
  {#if card.mine}
    <p class="text-sm text-subtle">Start reading at</p>
    <p class="mt-0.5 truncate font-mono text-base font-medium" title={card.mine.start}>{basename(card.mine.start)}</p>
    <p class="mt-1 text-sm text-subtlest">File {card.mine.start_index} of {card.files.length}. Each reviewer starts somewhere different, so every file gets read early.{card.weighted ? ' Your team misses more near the end of a diff, so later files come first.' : ''}</p>
  {:else}
    <p class="text-sm text-subtle">Add yourself as a reviewer to get a starting file.</p>
  {/if}
  {#if card.unplayed.length > 0}
    <p class="mt-3 text-sm font-semibold text-subtle">No comments yet on</p>
    <ul class="mt-1 space-y-0.5 font-mono text-sm">
      {#each card.unplayed.slice(0, 6) as f (f)}<li class="truncate" title={f}>{basename(f)}</li>{/each}
      {#if card.unplayed.length > 6}<li class="font-sans text-subtlest">and {card.unplayed.length - 6} more</li>{/if}
    </ul>
  {/if}
{/if}
