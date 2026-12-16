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
    <p class="mt-1 text-sm text-subtle">File {card.mine.start_index} of {card.files.length}. Each reviewer starts at a different file, so every file gets an early reader.</p>
    {@const others = card.unplayed.filter((f) => f !== card.mine?.start)}
    {#if others.length > 0}
      <p class="mt-3 font-semibold">Also not commented on yet</p>
      <ul class="mt-1 list-disc space-y-1.5 pl-5 text-sm">
        {#each others.slice(0, 6) as f (f)}<li><a class="block truncate font-mono" title={f} href={diff_link(f)} target="_top" onclick={(e) => open_url(diff_link(f), e)}>{basename(f)}</a></li>{/each}
        {#if others.length > 6}<li class="text-subtle">and {others.length - 6} more</li>{/if}
      </ul>
    {/if}
  {:else}
    <p class="text-subtle">Add yourself as a reviewer to get a starting file. Each reviewer starts at a different file, so every file gets an early reader.</p>
  {/if}
</div>
