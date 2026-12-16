<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { api, fixture_name } from '../lib/api';
  import { recall, remember } from '../lib/cache';
  import type { open_reveal, reveal_result, room_data } from '../lib/api';
  import { copy, source_or_kafka } from '../lib/source';
  import HowItWorks from './HowItWorks.svelte';
  import LibraryPicker from './LibraryPicker.svelte';
  import Surprise from './Surprise.svelte';
  import PrList from './PrList.svelte';
  import Result from './Result.svelte';
  import SectionMessage from './SectionMessage.svelte';
  import Settings from './Settings.svelte';
  import TeamTotals from './TeamTotals.svelte';
  import Tiles from './Tiles.svelte';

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
  // Which library: the one picked here, else the current drill's, else the first (Kafka). The page words itself from
  // the drill in progress while there is one, and from the picked library when you're about to start one.
  const libraries = $derived(data?.libraries ?? []);
  let picked = $state<string | null>(null);
  const chosen = $derived(libraries.find((l) => l.id === (picked ?? batch?.library)) ?? libraries[0] ?? null);
  const fallback = $derived(source_or_kafka(data?.headline.source));
  const pick_source = $derived(chosen?.source ?? fallback);
  const source = $derived(loading || (ready && !open) ? (batch?.source ?? fallback) : pick_source);
  const text = $derived(copy(source));
  const step_text = $derived(!batch ? '' : batch.progress < 2 ? text.creating : `Opening pull request ${Math.min(3, Math.floor((batch.progress - 2) / 3) + 1)} of 3…`);
  const decided_now = $derived(sealed ? decided : 0);

  // While a drill is loading, each `load` call sets up one more pull request; keep calling until it is ready.
  const cache_key = workspace ? 'room:workspace' : 'room';
  const poll = async (step = false) => {
    try {
      data = step ? await api.load() : await api.room();
      error = null;
      if (!fixture_name && data) remember(cache_key, data);
      if (data?.batch && !result && !fixture_name) {
        const known = recall<reveal_result>(`result:${data.batch.batch_id}`);
        if (known) result = known;
      }
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    clearTimeout(timer);
    if (data?.batch?.status === 'loading') timer = setTimeout(() => poll(true), step ? 300 : 0);
    else if (data?.batch?.status === 'ready' && !open) {
      void check();
      watch_until = Date.now() + 90_000;
      watch();
    } else if (data?.batch && !fixture_name) {
      // A finished drill: the cached result paints first, then the server's copy replaces it.
      void check();
    }
  };

  const sit = async (drill?: number) => {
    busy = true;
    result = null;
    try {
      data = await api.sit(drill, chosen?.id);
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
      if (!fixture_name && result && 'sealed' in result && !result.sealed) remember(`result:${batch.batch_id}`, result);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      checking = false;
    }
  };

  // The surprise drill: sent from here, set up a step per call while the page is open (like a practice drill), and
  // scored when all three are decided (by the reviewer-status trigger, or the check when the page regains focus).
  let s_busy = $state(false);
  let s_result = $state<{ id: string; reveal: open_reveal } | null>(null);
  let s_checked = '';
  let s_fetching = '';
  const quietly = async (fn: () => Promise<room_data>) => {
    try {
      data = await fn();
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  };
  const send_surprise = async () => {
    s_busy = true;
    await quietly(() => api.surprise(chosen?.id));
    s_busy = false;
  };
  const surprise_check = () => quietly(() => api.surprise_check());
  $effect(() => {
    const s = data?.surprise;
    if (!s) return;
    if (s.status === 'loading' && !fixture_name) {
      const t = setTimeout(() => void quietly(() => api.surprise_step()), 300);
      return () => clearTimeout(t);
    }
    if (s.status === 'ready' && !fixture_name && s_checked !== s.batch_id) {
      s_checked = s.batch_id;
      void surprise_check();
    }
    if (s.status === 'decided' && s_result?.id !== s.batch_id && s_fetching !== s.batch_id) {
      const id = s.batch_id;
      s_fetching = id;
      void api.reveal(id).then((r) => {
        if (r && 'sealed' in r && !r.sealed) s_result = { id, reveal: r };
      });
    }
  });
  const surprise_result = $derived(data?.surprise && s_result?.id === data.surprise.batch_id ? s_result.reveal : null);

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
    if (data?.surprise?.status === 'ready' && !fixture_name) void surprise_check();
    if (ready && !open) {
      void check();
      watch_until = Date.now() + 90_000;
      watch();
    }
  };

  onMount(() => {
    // Paint the last known state at once; the live answer replaces it when it arrives.
    if (!fixture_name) {
      const cached = recall<room_data>(cache_key);
      if (cached) {
        data = cached;
        const known = cached.batch ? recall<reveal_result>(`result:${cached.batch.batch_id}`) : null;
        if (known) result = known;
      }
    }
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
  {#if workspace && data?.team}<TeamTotals team={data.team} />{/if}

  {#if !data && !error}
    <div class="space-y-3" aria-busy="true" aria-label="Loading">
      <div class="skeleton h-7 w-1/2"></div>
      <div class="skeleton h-4 w-2/3"></div>
      <div class="skeleton h-4 w-1/3"></div>
      <div class="skeleton mt-4 h-10 w-48"></div>
    </div>
  {:else if data}
    {#if workspace && (!batch || batch.status === 'failed' || (ready && open))}
      <section class="mt-8" aria-labelledby="drill-h">
        <h2 id="drill-h" class="text-md font-semibold">{open ? 'Your last drill' : 'Try it yourself'}</h2>
        {#if open}
          {@const caught = open.trays.find((t) => t.tray === open.decoy_tray)?.verdict === 'caught'}
          {@const fa = open.trays.filter((t) => t.verdict === 'false_alarm').length}
          <p class="mt-1">{caught ? 'You caught the bug' : 'You missed the bug'} ({open.decoy.key}, found {open.decoy.days_to_fix} days later){fa ? `, with ${fa} false alarm${fa === 1 ? '' : 's'}` : ''}.</p>
        {:else}
          <p class="mt-1 max-w-copy text-subtle">{text.try_it}</p>
        {/if}
        <button class="btn-primary mt-3 h-10 px-4 text-md" onclick={() => sit()} disabled={busy}>{busy ? 'Setting up…' : open ? 'Sit another drill' : 'Sit a review drill'}</button>
        {#if batch?.status === 'failed'}<p class="mt-2 text-danger-text" role="alert">The last drill didn't finish setting up: {batch.error}</p>{/if}
      </section>
    {:else if !batch || batch.status === 'failed'}
      <div class="flex flex-col-reverse gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div class="max-w-copy">
          <h1 class="text-2xl font-semibold">Would your review catch the bug?</h1>
          <p class="mt-3 text-md text-subtle">{text.lead}</p>
          {#if source.kafka}
            <p class="mt-3 text-md">Kafka's own reviewers approved all <strong>{data.headline.decoys}</strong> of these bugs; only <strong>{data.headline.about}</strong> got a comment on the bug.</p>
          {:else}
            <p class="mt-3 text-md">All <strong>{chosen?.decoys ?? data.headline.decoys}</strong> of these bugs were merged into {source.name} and fixed later.</p>
          {/if}
          {#if libraries.length > 1 && chosen}<LibraryPicker {libraries} value={chosen.id} onpick={(id) => (picked = id)} />{/if}
          <div class="mt-5">
            <button class="btn-primary h-10 px-4 text-md" onclick={() => sit()} disabled={busy}>{busy ? 'Setting up…' : 'Sit a review drill'}</button>
          </div>
          <p class="mt-3 text-subtle">Decoy creates a private <span class="font-mono text-sm">{source.sandbox}</span> repository with the three pull requests. Setting up takes about a minute.</p>
        </div>
        <Tiles />
      </div>
      {#if batch?.status === 'failed'}
        <div class="mt-4 max-w-copy">
          <SectionMessage appearance="error" title="The last drill didn't finish setting up">
            <p>{batch.error} Press the button again to start a fresh one.</p>
          </SectionMessage>
        </div>
      {/if}
      {#if libraries.length > 0}<Surprise surprise={data.surprise ?? null} result={surprise_result} busy={s_busy} onsend={send_surprise} />{/if}
      <HowItWorks onpick={(n) => sit(n)} source={pick_source} drills={chosen?.drills ?? 9} />
    {:else if loading}
      <h1 class="{workspace ? 'mt-10 text-xl' : 'text-2xl'} font-semibold">Setting up your drill</h1>
      <p class="mt-2 text-subtle">{step_text} This takes about a minute. If it stops moving for two minutes, reload the page and it picks up where it left off.</p>
      <div class="mt-4" role="progressbar" aria-label="Setting up the drill" aria-valuemin="0" aria-valuemax={batch.of} aria-valuenow={batch.progress}>
        <div class="h-1.5 w-full overflow-hidden rounded-full bg-neutral"><div class="h-1.5 rounded-full bg-brand transition-[width] duration-500" style="width: {Math.round((100 * batch.progress) / batch.of)}%"></div></div>
      </div>
      <div class="mt-4"><PrList {batch} /></div>
    {:else if open}
      <div class={workspace ? 'mt-10' : ''}><Result reveal={open} /></div>
      <h3 class="mt-8 font-semibold">The three pull requests</h3>
      <div class="mt-2"><PrList {batch} opened={open} /></div>
      {#if libraries.length > 1 && chosen}<LibraryPicker {libraries} value={chosen.id} onpick={(id) => (picked = id)} />{/if}
      <div class="mt-6"><button class="btn-primary" onclick={() => sit()} disabled={busy}>{busy ? 'Setting up…' : 'Sit another drill'}</button></div>
      {#if !workspace && libraries.length > 0}<Surprise surprise={data.surprise ?? null} result={surprise_result} busy={s_busy} onsend={send_surprise} />{/if}
      {#if !workspace}<HowItWorks onpick={(n) => sit(n)} source={pick_source} drills={chosen?.drills ?? 9} />{/if}
    {:else if !result}
      <div class="{workspace ? 'mt-10' : ''} space-y-3" aria-busy="true" aria-label="Loading your drill">
        <div class="skeleton h-7 w-2/3"></div>
        <div class="skeleton h-4 w-1/2"></div>
        <div class="card divide-y divide-[color:var(--ds-border)]">
          {#each [0, 1, 2] as i (i)}<div class="flex items-center gap-3 px-4 py-3"><div class="skeleton h-4 w-4"></div><div class="skeleton h-4 flex-1"></div><div class="skeleton h-4 w-16"></div></div>{/each}
        </div>
      </div>
    {:else}
      <h1 class="{workspace ? 'mt-10 text-xl' : 'text-2xl'} font-semibold">Review the three pull requests</h1>
      <p class="mt-2 text-md text-subtle">
        Review each one as you normally would: comment on anything you'd question, then approve or request changes. One of them
        later needed a bug fix.
      </p>
      <div class="mt-4"><PrList {batch} decisions={sealed?.decisions ?? {}} /></div>
      <p class="mt-4 text-subtle" aria-live="polite">{decided_now} of 3 reviewed.{decided_now < 3 ? ' Your result appears here when all three are done.' : ' Getting your result…'}</p>
    {/if}

    {#if error}
      <div class="mt-4 max-w-copy"><SectionMessage appearance="error" title="Something went wrong"><p>{error}</p></SectionMessage></div>
    {/if}

    {#if workspace && data.dealing && data.author && !loading}
      <details class="mt-10 border-t border-border pt-4">
        <summary class="cursor-pointer font-medium">Settings</summary>
        <Settings dealing={data.dealing} author={data.author} onchange={(r) => (data = r)} />
      </details>
    {/if}
  {:else}
    <div class="max-w-copy"><SectionMessage appearance="error" title="Decoy couldn't open"><p>{error}</p></SectionMessage></div>
  {/if}
</main>
