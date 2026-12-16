<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '../lib/api';
  import type { panel_data } from '../lib/api';
  import Reveal from './Reveal.svelte';
  import HandBody from './HandBody.svelte';

  let data = $state<panel_data | null>(null);
  let error = $state<string | null>(null);
  const load = async () => {
    try {
      data = await api.panel();
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  };
  onMount(load);
</script>

<div class="px-1 py-2">
  {#if error}
    <p class="border-l-2 border-threat pl-3 text-small" role="alert">{error}</p>
  {:else if !data}
    <p class="text-small text-muted">Reading this pull request…</p>
  {:else if data.kind === 'drill'}
    {#if 'forbidden' in data.reveal}
      <p class="text-small">This is a review drill dealt to someone else. Its result goes only to them.</p>
    {:else if data.reveal.sealed}
      <p class="eyebrow">Decoy drill · Tray {data.tray}</p>
      <p class="mt-1 text-body">One of three trays shipped a bug that Apache later fixed. Decide all three to see which.</p>
      <p class="mt-2 text-small text-muted num">
        Decided: {Object.entries(data.reveal.decided).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none yet'}
      </p>
      <button class="btn-quiet mt-3" onclick={load}>Check again</button>
    {:else}
      <Reveal reveal={data.reveal} compact={true} />
    {/if}
  {:else}
    <HandBody card={data.card} />
  {/if}
</div>
