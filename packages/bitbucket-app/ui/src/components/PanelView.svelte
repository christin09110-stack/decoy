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
  // Re-check every 6 s for 90 s while this drill is waiting (and again whenever the tab regains focus), so the result
  // appears on its own after the third approval.
  let until = 0;
  let t: ReturnType<typeof setTimeout> | undefined;
  const waiting = () => data?.kind === 'drill' && 'sealed' in data.reveal && data.reveal.sealed === true;
  const watch = () => {
    clearTimeout(t);
    if (!waiting() || Date.now() > until) return;
    t = setTimeout(async () => {
      await load();
      watch();
    }, 6000);
  };
  const start = () => {
    until = Date.now() + 90_000;
    watch();
  };
  onMount(() => {
    void load().then(start);
    const f = () => void load().then(start);
    window.addEventListener('focus', f);
    return () => {
      clearTimeout(t);
      window.removeEventListener('focus', f);
    };
  });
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
        <button class="btn-default mt-3" onclick={() => load().then(start)} disabled={busy}>{busy ? 'Checking…' : 'Check again'}</button>
      </SectionMessage>
    {:else}
      <Result reveal={data.reveal} compact={true} />
    {/if}
  {:else}
    <Hand card={data.card} />
  {/if}
</div>
