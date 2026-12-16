<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '../lib/api';
  import type { panel_data } from '../lib/api';
  import Hand from './Hand.svelte';
  import PrList from './PrList.svelte';
  import Result from './Result.svelte';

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

  // Bitbucket doesn't tell the panel when you approve, so while the drill is waiting it looks again every 6 s for
  // 90 s after it opens and whenever the tab regains focus.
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

<div class="px-3 py-2">
  {#if error}
    <p class="text-danger-text" role="alert">Decoy couldn't read this pull request: {error}</p>
  {:else if !data}
    <div class="space-y-2" aria-busy="true" aria-label="Loading"><div class="skeleton h-4 w-1/2"></div><div class="skeleton h-4 w-3/4"></div></div>
  {:else if data.kind === 'drill'}
    {#if 'forbidden' in data.reveal}
      <p class="text-subtle">This pull request is part of someone else's review drill. The result goes only to them.</p>
    {:else if data.reveal.sealed && data.mode === 'queue'}
      <!-- A drill dealt into the review queue stays silent until it is decided. -->
    {:else if data.reveal.sealed}
      {@const n = Object.values(data.reveal.decided).filter(Boolean).length}
      <p class="font-semibold">Part of your review drill: {n} of 3 done</p>
      <p class="mt-1 text-subtle">Review it as you normally would. Your result appears here when all three are approved or have changes requested.</p>
      {#if data.batch}<div class="mt-3"><PrList batch={data.batch} decisions={data.reveal.decisions} compact={true} current={data.tray} /></div>{/if}
    {:else}
      <Result reveal={data.reveal} compact={true} />
    {/if}
  {:else if data.card.kind === 'deal' && data.card.mine && data.card.files.length > 1}
    <Hand card={data.card} />
  {/if}
</div>
