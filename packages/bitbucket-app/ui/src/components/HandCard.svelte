<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '../lib/api';
  import type { card_view } from '../lib/api';
  import Hand from './Hand.svelte';

  let card = $state<card_view | null>(null);
  let error = $state<string | null>(null);
  onMount(async () => {
    try {
      card = await api.card();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  });
</script>

<div class="p-1">
  {#if card}<Hand {card} />{:else if error}<p class="text-sm text-danger-text" role="alert">{error}</p>{:else}<div class="skeleton h-4 w-2/3" aria-busy="true" aria-label="Loading"></div>{/if}
</div>
