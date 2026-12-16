<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '../lib/api';
  import type { panel_data } from '../lib/api';
  import Hand from './Hand.svelte';
  import Result from './Result.svelte';
  import SectionMessage from './SectionMessage.svelte';

  let data = $state<panel_data | null>(null);
  let error = $state<string | null>(null);
  let busy = $state(false);
  const load = async () => {
    busy = true;
    try {
      data = await api.panel();
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  };
  onMount(load);
</script>

<div class="py-2">
  {#if error}
    <SectionMessage appearance="error" title="Decoy couldn't read this pull request"><p>{error}</p></SectionMessage>
  {:else if !data}
    <div class="space-y-2" aria-busy="true" aria-label="Loading"><div class="skeleton h-4 w-1/2"></div><div class="skeleton h-4 w-3/4"></div></div>
  {:else if data.kind === 'drill'}
    {#if 'forbidden' in data.reveal}
      <p class="text-subtle">This pull request is part of someone else's review drill. Its result goes only to them.</p>
    {:else if data.reveal.sealed}
      {@const n = Object.values(data.reveal.decided).filter(Boolean).length}
      <SectionMessage title="This pull request is part of your review drill">
        <p>Review it as you normally would. Your result appears here once all three drill pull requests are approved or have changes requested ({n} of 3 so far).</p>
        <button class="btn-default mt-3" onclick={load} disabled={busy}>{busy ? 'Checking…' : 'Check again'}</button>
      </SectionMessage>
    {:else}
      <Result reveal={data.reveal} compact={true} />
    {/if}
  {:else}
    <Hand card={data.card} />
  {/if}
</div>
