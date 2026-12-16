<script lang="ts">
  import type { position_counts } from '@decoy/core';
  let { positions }: { positions: position_counts } = $props();
  const thirds = $derived([
    { key: 'first', label: 'First third of the files' },
    { key: 'middle', label: 'Middle third' },
    { key: 'last', label: 'Last third' },
  ] as const);
  const total = $derived(positions.first.sat + positions.middle.sat + positions.last.sat);
</script>

{#if total > 0}
  <div class="mt-8 max-w-3xl">
    <p class="eyebrow">Where the bug sat, and what got caught</p>
    <ol class="mt-3 grid grid-cols-3 border-y border-rule">
      {#each thirds as t, i (t.key)}
        {@const p = positions[t.key]}
        <li class="px-3 py-3 {i > 0 ? 'border-l border-rule' : ''}">
          <p class="text-small text-muted">{t.label}</p>
          <p class="mt-1 font-mono num">{p.sat === 0 ? '—' : `caught ${p.caught} of ${p.sat}`}</p>
        </li>
      {/each}
    </ol>
    <p class="mt-2 text-small text-muted">Dealer uses this. Once six decoys are in and the last third trails, it deals real pull requests tail first.</p>
  </div>
{/if}
