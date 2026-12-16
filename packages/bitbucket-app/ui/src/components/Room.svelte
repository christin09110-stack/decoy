<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { api } from '../lib/api';
  import { HEADLINE } from '../../../src/headline';
  import type { reveal_result, room_data } from '../lib/api';
  import Belt from './Belt.svelte';
  import Reveal from './Reveal.svelte';
  import TeamPanel from './TeamPanel.svelte';
  import Rules from './Rules.svelte';
  import Different from './Different.svelte';
  import AuthorRota from './AuthorRota.svelte';
  import QueueSetting from './QueueSetting.svelte';

  let data = $state<room_data | null>(null);
  let error = $state<string | null>(null);
  let busy = $state(false);
  let checking = $state(false);
  let result = $state<reveal_result | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const batch = $derived(data?.batch ?? null);
  const loading = $derived(batch?.status === 'loading');
  const ready = $derived(batch?.status === 'ready');
  const open = $derived(result && 'sealed' in result && !result.sealed ? result : null);
  const sealed = $derived(result && 'sealed' in result && result.sealed ? result : null);

  // While a batch is loading, each call to `load` puts up one more step; the room keeps calling until it is ready.
  const poll = async (step = false) => {
    try {
      data = step ? await api.load() : await api.room();
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    clearTimeout(timer);
    if (data?.batch?.status === 'loading') timer = setTimeout(() => poll(true), step ? 300 : 0);
    else if (data?.batch?.status === 'ready' && !open) void check();
  };

  const sit = async () => {
    busy = true;
    result = null;
    try {
      data = await api.sit();
      error = null;
      if (data.batch?.status === 'loading') timer = setTimeout(() => poll(true), 0);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  };

  const check = async () => {
    if (!batch) return;
    checking = true;
    try {
      result = await api.reveal(batch.batch_id);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      checking = false;
    }
  };

  const on_focus = () => {
    if (ready && !open) void check();
  };

  onMount(() => {
    void poll(false);
    window.addEventListener('focus', on_focus);
  });
  onDestroy(() => {
    clearTimeout(timer);
    window.removeEventListener('focus', on_focus);
  });
</script>

<main class="mx-auto max-w-room px-5 pb-16 pt-8 sm:px-8">
  {#if !data && !error}
    <header class="max-w-measure">
      <p class="eyebrow">Review drill</p>
      <h1 class="mt-2 font-display text-headline font-semibold" style="font-stretch: 94%">
        Apache Kafka reviewers approved <span class="text-threat [font-variant-numeric:tabular-nums]">{HEADLINE.misses} of {HEADLINE.of}</span>
        changes that later needed a bug fix without a comment on the lines that broke.
      </h1>
      <p class="mt-6 text-small text-muted" aria-live="polite">Opening your drill room…</p>
    </header>
  {:else if data}
    <header class="max-w-measure">
      <p class="eyebrow">Review drill</p>
      <h1 class="mt-2 font-display text-headline font-semibold" style="font-stretch: 94%">
        Apache Kafka reviewers approved <span class="text-threat [font-variant-numeric:tabular-nums]">{data.headline.misses} of {data.headline.of}</span>
        changes that later needed a bug fix without a comment on the lines that broke.
      </h1>
      <p class="mt-4 text-lead text-muted">
        Sit one of them now. You get three real Kafka changes as pull requests. One of them shipped a bug that Apache later
        fixed. Review them as you normally would.
      </p>
    </header>

    {#if !batch || batch.status === 'failed'}
      <div class="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button class="btn-primary" onclick={sit} disabled={busy}>{busy ? 'Dealing…' : 'Sit a drill'}</button>
        <p class="text-small text-muted">About 10 minutes. Three pull requests, each under 150 lines of source.</p>
      </div>
      {#if batch?.status === 'failed'}
        <p class="mt-4 max-w-measure border-l-2 border-threat pl-3 text-small" role="alert">
          The last drill didn’t finish loading: {batch.error}. Sitting again deals a fresh batch.
        </p>
      {/if}
    {/if}

    {#if batch && (loading || ready)}
      <section class="mt-10" aria-labelledby="belt-h">
        <div class="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="belt-h" class="font-display text-title font-semibold">
            {loading ? 'Loading your drill' : open ? 'Your drill, opened' : 'Your drill'}
          </h2>
          {#if ready && !open}
            <button class="btn-quiet" onclick={check} disabled={checking}>{checking ? 'Checking…' : 'Check my decisions'}</button>
          {/if}
        </div>
        <Belt {batch} sealed={sealed} opened={open} />
        {#if ready && !open}
          <p class="mt-4 max-w-measure text-small text-muted">
            Open each tray, comment inline on anything you would question, then Approve or Request changes. When all three
            are decided, the reveal opens here and on each pull request.
          </p>
        {/if}
      </section>
    {/if}

    {#if open}
      <Reveal reveal={open} />
      <div class="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button class="btn-primary" onclick={sit} disabled={busy}>{busy ? 'Dealing…' : 'Sit another'}</button>
        <p class="text-small text-muted">A new batch from the library. No repeats until you have sat them all.</p>
      </div>
    {/if}

    {#if error}
      <p class="mt-6 max-w-measure border-l-2 border-threat pl-3 text-small" role="alert">{error}</p>
    {/if}

    <TeamPanel team={data.team} show_you={!open} />
    {#if data.dealing}<QueueSetting dealing={data.dealing} onchange={(r) => (data = r)} />{/if}
    {#if data.author}<AuthorRota author={data.author} onchange={(r) => (data = r)} />{/if}
    <Different />
    <Rules />
  {:else}
    <p class="max-w-measure border-l-2 border-threat pl-3" role="alert">{error}</p>
  {/if}
</main>
