<script lang="ts">
  // A shape per verdict so the meaning never rests on colour alone: ring = clear, cross = threat let through,
  // filled square = caught, half square = sensed, triangle = false alarm.
  let { verdict }: { verdict: string } = $props();
</script>

<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" class="shrink-0">
  {#if verdict === 'caught'}
    <rect x="1.5" y="1.5" width="11" height="11" class="fill-clear" />
  {:else if verdict === 'correct_pass'}
    <circle cx="7" cy="7" r="5" fill="none" stroke-width="2.2" class="stroke-clear" />
  {:else if verdict === 'missed'}
    <path d="M2 2 L12 12 M12 2 L2 12" stroke-width="2.4" class="stroke-threat" />
  {:else if verdict === 'sensed'}
    <rect x="1.5" y="1.5" width="11" height="11" fill="none" stroke-width="1.6" class="stroke-mark" /><rect x="1.5" y="7" width="11" height="5.5" class="fill-mark" />
  {:else if verdict === 'false_alarm'}
    <path d="M7 1.5 L12.8 12 L1.2 12 Z" fill="none" stroke-width="1.8" class="stroke-mark" />
  {:else}
    <circle cx="7" cy="7" r="5" fill="none" stroke-width="1.5" stroke-dasharray="2 2" class="stroke-muted" />
  {/if}
</svg>
