<script lang="ts">
  import type { card_view } from '../lib/api';
  import { open_url } from '../lib/api';
  import { basename } from '../lib/format';

  let { card }: { card: card_view } = $props();
  const diff_link = (path: string) => (card.kind === 'deal' && card.pr_url ? `${card.pr_url}/diff#chg-${path}` : '');
</script>

<div class="p-3">
  {#if card.kind === 'drill'}
    <p class="font-semibold">Review drill</p>
    <p class="mt-1 text-subtle">{card.revealed ? 'Your result is in the Decoy panel on this pull request.' : 'Read every file before you decide.'}</p>
  {:else if card.files.length <= 1}
    <p class="text-subtle">Only one file changed here.</p>
  {:else if card.mine}
    <p class="font-semibold">Start with this file</p>
    <a class="mt-1 block break-all font-mono text-sm font-medium" href={diff_link(card.mine.start)} target="_top" onclick={(e) => open_url(diff_link(card.mine?.start ?? ''), e)}>{basename(card.mine.start)}</a>
    <p class="mt-1 text-sm text-subtle">File {card.mine.start_index} of {card.files.length}. Each reviewer starts at a different file, so every file gets an early reader.{card.weighted ? ' Your team misses more near the end of a diff, so later files come first.' : ''}</p>
    {#if card.unplayed.length > 0}
      <p class="mt-3 font-semibold">Not commented on yet</p>
      <ul class="mt-1 space-y-1 text-sm">
        {#each card.unplayed.slice(0, 6) as f (f)}<li class="flex items-center gap-2"><span class="h-3 w-3 shrink-0 rounded-sm border border-border" aria-hidden="true"></span><a class="truncate font-mono" title={f} href={diff_link(f)} target="_top" onclick={(e) => open_url(diff_link(f), e)}>{basename(f)}</a></li>{/each}
        {#if card.unplayed.length > 6}<li class="text-subtle">and {card.unplayed.length - 6} more</li>{/if}
      </ul>
    {/if}
  {:else}
    <p class="text-subtle">Add yourself as a reviewer to get a starting file. Each reviewer starts at a different file, so every file gets an early reader.</p>
  {/if}
</div>
