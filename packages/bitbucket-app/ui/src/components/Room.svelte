<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { api } from '../lib/api';
  import type { reveal_result, room_data } from '../lib/api';
  import HowItWorks from './HowItWorks.svelte';
  import PrList from './PrList.svelte';
  import Result from './Result.svelte';
  import SectionMessage from './SectionMessage.svelte';
  import Settings from './Settings.svelte';
  import TeamTotals from './TeamTotals.svelte';

  let { workspace = false }: { workspace?: boolean } = $props();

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
  const decided = $derived(sealed ? Object.values(sealed.decided).filter(Boolean).length : 0);
  const step_text = $derived(!batch ? '' : batch.progress < 2 ? 'Creating the kafka-sandbox repository…' : `Opening pull request ${Math.min(3, Math.floor((batch.progress - 2) / 3) + 1)} of 3…`);

  // While a drill is loading, each `load` call sets up one more pull request; keep calling until it is ready.
  const poll = async (step = false) => {
    try {
      data = step ? await api.load() : await api.room();
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    clearTimeout(timer);
    if (data?.batch?.status === 'loading') timer = setTimeout(() => poll(true), step ? 300 : 0);
    else if (data?.batch?.status === 'ready' && !open) {
      void check();
      watch_until = Date.now() + 90_000;
      watch();
    }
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

  // Bitbucket can't tell the page when you approve, so while the result is waiting, look again every 6 s for 90 s
  // after the page loads or regains focus.
  let watch_until = 0;
  let watch_timer: ReturnType<typeof setTimeout> | undefined;
  const watch = () => {
    clearTimeout(watch_timer);
    if (!ready || open || Date.now() > watch_until) return;
    watch_timer = setTimeout(async () => {
      if (!checking) await check();
      watch();
    }, 6000);
  };
  const on_focus = () => {
    if (ready && !open) {
      void check();
      watch_until = Date.now() + 90_000;
      watch();
    }
  };

  onMount(() => {
    void poll(false);
    window.addEventListener('focus', on_focus);
  });
  onDestroy(() => {
    clearTimeout(timer);
    clearTimeout(watch_timer);
    window.removeEventListener('focus', on_focus);
  });
</script>

<main class="mx-auto max-w-page px-4 pb-12 pt-6 sm:px-6">
  {#if !data && !error}
    <h1 class="text-xl font-semibold">Review drill</h1>
    <p class="mt-2 max-w-copy text-md text-subtle">
      Review three real pull requests from Apache Kafka. One of them later needed a bug fix. See whether you'd have caught it.
    </p>
    <div class="mt-5" aria-busy="true" aria-label="Loading"><div class="skeleton h-10 w-60"></div></div>
  {:else if data}
    {#if !batch || batch.status === 'failed'}
      <h1 class="text-xl font-semibold">Review drill</h1>
      <p class="mt-2 max-w-copy text-md text-subtle">
        Review three real pull requests from Apache Kafka. One of them later needed a bug fix. See whether you'd have caught it.
      </p>
      <div class="mt-5">
        <button class="btn-primary h-10 px-4 text-md" onclick={sit} disabled={busy}>{busy ? 'Setting up…' : 'Sit a 10-minute review drill'}</button>
      </div>
      <p class="mt-3 max-w-copy text-sm text-subtlest">In Kafka's own reviews, {data.headline.misses} of {data.headline.of} small changes that later needed a fix were approved with no comment near the bug.</p>
      {#if batch?.status === 'failed'}
        <div class="mt-4 max-w-copy">
          <SectionMessage appearance="error" title="The last drill didn't finish setting up">
            <p>{batch.error} Press the button again to start a fresh one.</p>
          </SectionMessage>
        </div>
      {/if}
    {:else if loading}
      <h1 class="text-xl font-semibold">Setting up your drill</h1>
      <div class="mt-4 max-w-copy" role="progressbar" aria-label="Setting up the drill" aria-valuemin="0" aria-valuemax={batch.of} aria-valuenow={batch.progress}>
        <div class="h-1.5 w-full overflow-hidden rounded-full bg-neutral"><div class="h-1.5 rounded-full bg-brand transition-[width] duration-500" style="width: {Math.round((100 * batch.progress) / batch.of)}%"></div></div>
        <p class="mt-2 text-sm text-subtle">{step_text} This takes about a minute; the pull requests appear below as they're ready.</p>
      </div>
      <div class="mt-6"><PrList {batch} /></div>
    {:else if open}
      <h1 class="text-xl font-semibold">Your drill result</h1>
      <Result reveal={open} />
      <h3 class="mt-8 text-md font-semibold">The three pull requests</h3>
      <div class="mt-2"><PrList {batch} opened={open} /></div>
      <div class="mt-6"><button class="btn-primary" onclick={sit} disabled={busy}>{busy ? 'Setting up…' : 'Sit another drill'}</button></div>
    {:else}
      <h1 class="text-xl font-semibold">Your review drill</h1>
      <div class="mt-4 max-w-copy">
        <SectionMessage>
          <p>Review these three pull requests as you normally would: comment on anything you'd question, then approve or request changes. One of them later needed a bug fix.</p>
        </SectionMessage>
      </div>
      <div class="mt-4"><PrList {batch} decisions={sealed?.decisions ?? null} /></div>
      <div class="mt-4 flex flex-wrap items-center gap-3">
        <button class="btn-primary" onclick={check} disabled={checking || (sealed !== null && decided < 3)}>{checking ? 'Checking…' : 'Show my result'}</button>
        {#if sealed}<p class="text-sm text-subtle" aria-live="polite">{decided} of 3 reviewed. Approve or request changes on {3 - decided === 1 ? 'the last one' : `the other ${3 - decided}`} and your result appears here.</p>{/if}
      </div>
    {/if}

    {#if error}
      <div class="mt-4 max-w-copy"><SectionMessage appearance="error" title="Something went wrong"><p>{error}</p></SectionMessage></div>
    {/if}

    {#if workspace && data.team}<TeamTotals team={data.team} />{/if}
    {#if data.dealing && data.author && !loading}<Settings dealing={data.dealing} author={data.author} onchange={(r) => (data = r)} />{/if}
    <HowItWorks />
  {:else}
    <div class="max-w-copy"><SectionMessage appearance="error" title="Decoy couldn't open"><p>{error}</p></SectionMessage></div>
  {/if}
</main>
