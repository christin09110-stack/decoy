<script lang="ts">
  // Hits and false alarms, always side by side. Counts until ten decoys, then rates.
  type gauge = { count: number; of: number; percent: number | null; label: string };
  let { title, gauges, decoys, note = true }: { title: string; gauges: { hits: gauge; false_alarms: gauge; flags_everything: boolean }; decoys: number; note?: boolean } = $props();

  const fill = (g: gauge) => (g.of === 0 ? 0 : Math.round((100 * g.count) / g.of));
</script>

<div class="mt-8 flex flex-wrap items-end gap-8">
  <div>
    <p class="eyebrow">{title}</p>
    <div class="mt-3 flex items-end gap-6">
      {#each [{ g: gauges.hits, name: 'Hits', sub: 'decoys caught', cls: 'bg-clear' }, { g: gauges.false_alarms, name: 'False alarms', sub: 'clean changes flagged', cls: 'bg-mark' }] as row (row.name)}
        <div class="flex items-end gap-3">
          <div class="relative h-24 w-3 bg-rule" role="img" aria-label="{row.name}: {row.g.label}">
            <div class="absolute inset-x-0 bottom-0 {row.cls}" style="height: {fill(row.g)}%"></div>
          </div>
          <div>
            <p class="font-display text-title font-semibold num">{row.g.label}</p>
            <p class="text-small text-muted">{row.name}: {row.sub}</p>
          </div>
        </div>
      {/each}
    </div>
  </div>
  {#if note || gauges.flags_everything}<p class="max-w-sm text-small text-muted">
    {#if decoys === 0}
      Nothing sat yet.
    {:else if gauges.flags_everything}
      You asked for changes on everything, so every decoy counts as a hit and every clean change as a false alarm.
    {:else}
      Two numbers, never one score: catching decoys only counts for much if clean changes get through.
    {/if}
  </p>{/if}
</div>
