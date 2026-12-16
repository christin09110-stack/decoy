<script lang="ts">
  import type { batch_view, open_reveal, sealed_reveal } from '../lib/api';
  import { open_url } from '../lib/api';
  import { decision_word, plural, verdict_word } from '../lib/format';
  import Mark from './Mark.svelte';

  let { batch, sealed = null, opened = null }: { batch: batch_view; sealed?: sealed_reveal | null; opened?: open_reveal | null } = $props();

  const loading = $derived(batch.status === 'loading');
  const pct = $derived(Math.round((100 * batch.progress) / batch.of));
  const result_of = (tray: string) => opened?.trays.find((t) => t.tray === tray) ?? null;
</script>

{#if loading}
  <div class="mt-4" role="progressbar" aria-label="Loading the drill" aria-valuemin="0" aria-valuemax={batch.of} aria-valuenow={batch.progress}>
    <div class="h-1 w-full bg-rule"><div class="h-1 bg-cobalt transition-[width] duration-500" style="width: {pct}%"></div></div>
    <p class="mt-2 text-small text-muted num">Putting the trays on the belt: step {batch.progress} of {batch.of}</p>
  </div>
{/if}

<ol class="mt-4 grid border-y border-rule sm:grid-cols-3 sm:divide-x sm:divide-rule" aria-label="Trays">
  {#each batch.trays as t (t.tray)}
    {@const r = result_of(t.tray)}
    {@const is_decoy = opened?.decoy_tray === t.tray}
    <li
      class="relative flex flex-col gap-3 border-b border-rule px-1 py-5 last:border-b-0 sm:border-b-0 sm:px-5 {is_decoy ? 'bg-threat-wash' : ''}"
    >
      {#if is_decoy}<span class="absolute inset-x-0 top-0 h-1 bg-threat" aria-hidden="true"></span>{/if}
      <div class="flex items-start justify-between gap-3">
        <span class="font-display text-tray font-bold text-ink" style="font-stretch: 70%" aria-label="Tray {t.tray}">{t.tray}</span>
        {#if r}
          <span class="mt-1 inline-flex items-center gap-1.5 text-small font-semibold">
            <Mark verdict={r.verdict} />{verdict_word[r.verdict]}
          </span>
        {:else if sealed}
          <span class="mt-1 text-small {sealed.decided[t.tray as 'A'] ? 'text-ink' : 'text-muted'}">
            {sealed.decided[t.tray as 'A'] ? 'Decided' : 'Not decided yet'}
          </span>
        {/if}
      </div>
      {#if is_decoy}<p class="eyebrow !text-threat">The decoy</p>{/if}
      <p class="line-clamp-2 font-medium leading-snug">{t.title}</p>
      <p class="text-small text-muted num">{plural(t.lines, 'line')} changed · {plural(t.files, 'file')}</p>
      {#if r}<p class="text-small text-muted">You: {decision_word[r.decision]}</p>{/if}
      <div class="mt-auto">
        {#if t.url}
          <a href={t.url} target="_top" class="text-small font-medium" onclick={(e) => open_url(t.url as string, e)}>Open pull request #{t.pr_id}</a>
        {:else}
          <span class="text-small text-muted">{loading ? 'Loading…' : ''}</span>
        {/if}
      </div>
    </li>
  {/each}
</ol>
