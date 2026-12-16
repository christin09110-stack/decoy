<script lang="ts">
  // "Send me a surprise drill": a drill dealt into your own review queue, the way the team setting deals them, so you
  // meet it among your normal reviews. While it is on its way the page shows only how far it is, never what it is.
  import type { open_reveal, surprise_view } from '../lib/api';
  import Result from './Result.svelte';
  import SectionMessage from './SectionMessage.svelte';

  let { surprise, result = null, busy = false, onsend }: { surprise: surprise_view | null; result?: open_reveal | null; busy?: boolean; onsend: () => void } = $props();
  const status = $derived(surprise?.status ?? null);
</script>

<section class="mt-10 border-t border-border pt-6" aria-labelledby="surprise-h">
  <h2 id="surprise-h" class="text-md font-semibold">Surprise drill</h2>
  {#if status === 'loading' || status === 'ready'}
    <div class="mt-3 max-w-copy">
      <SectionMessage appearance={status === 'ready' ? 'success' : 'information'} title={status === 'ready' ? 'Your surprise drill is in your pull requests' : 'Your surprise drill is on its way'}>
        <p>It will show up in your pull requests like any other review. Review it normally; Decoy tells you afterwards.</p>
        {#if status === 'loading'}
          <p class="mt-2 text-subtle">Setting it up takes about a minute. Keep this page open until it's done.</p>
          <div class="mt-3" role="progressbar" aria-label="Setting up the surprise drill" aria-valuemin="0" aria-valuemax={surprise?.of} aria-valuenow={surprise?.progress}>
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-neutral"><div class="h-1.5 rounded-full bg-brand transition-[width] duration-500" style="width: {Math.round((100 * (surprise?.progress ?? 0)) / (surprise?.of ?? 1))}%"></div></div>
          </div>
        {/if}
      </SectionMessage>
    </div>
  {:else}
    {#if status === 'decided' && result}
      <div class="mt-4"><Result reveal={result} compact={true} heading_id="surprise-result-h" /></div>
    {:else if status === 'failed'}
      <p class="mt-2 text-danger-text" role="alert">The last surprise drill didn't finish setting up: {surprise?.error}</p>
    {:else}
      <p class="mt-1 max-w-copy text-subtle">Decoy puts a drill among the pull requests waiting for your review, with nothing to mark it. You review it like any other, and Decoy tells you how you did once you've decided.</p>
    {/if}
    <button class="btn-default mt-3 h-10 px-4 text-md" onclick={onsend} disabled={busy}>{busy ? 'Sending…' : status === 'decided' ? 'Send me another surprise drill' : 'Send me a surprise drill'}</button>
  {/if}
</section>
