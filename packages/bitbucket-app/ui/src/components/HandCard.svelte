<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '../lib/api';
  import type { card_view } from '../lib/api';
  import HandBody from './HandBody.svelte';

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

<div class="p-2">
  {#if card}<HandBody {card} />{:else if error}<p class="text-small" role="alert">{error}</p>{:else}<p class="text-small text-muted">Dealing…</p>{/if}
</div>
