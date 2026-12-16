<script lang="ts">
  // The three pull requests, as a plain list in Bitbucket's own style. Magenta means only one thing: the bug.
  import type { batch_view, open_reveal } from '../lib/api';
  import { open_url } from '../lib/api';
  import { plural } from '../lib/format';
  import Icon from './Icon.svelte';

  type look = 'default' | 'success' | 'moved' | 'inprogress' | 'bug';
  let { batch, decisions = null, opened = null, compact = false, current = null }: { batch: batch_view; decisions?: Record<string, string> | null; opened?: open_reveal | null; compact?: boolean; current?: string | null } = $props();
  const loading = $derived(batch.status === 'loading');
  const next = $derived(!opened && decisions ? batch.trays.find((t) => (decisions?.[t.tray] ?? 'none') === 'none')?.tray : undefined);
  const building = $derived(loading ? batch.trays.find((t) => !t.url)?.tray : undefined);

  const state_of = (tray: string): { label: string; look: look } => {
    const r = opened?.trays.find((t) => t.tray === tray);
    if (r) {
      if (r.kind === 'decoy') return { label: 'Had the bug', look: 'bug' };
      return r.verdict === 'false_alarm' ? { label: 'Clean · false alarm', look: 'moved' } : { label: 'Clean', look: 'success' };
    }
    const d = decisions?.[tray];
    if (d === 'approved') return { label: 'Approved', look: 'success' };
    if (d === 'changes_requested') return { label: 'Changes requested', look: 'moved' };
    if (d === 'merged') return { label: 'Merged', look: 'inprogress' };
    return { label: 'To review', look: 'default' };
  };
  const cls: Record<look, string> = {
    default: 'bg-neutral text-subtle',
    success: 'bg-success-bg text-success-text',
    moved: 'bg-warning-bg text-warning-text',
    inprogress: 'bg-info-bg text-info-text',
    bug: 'bg-lit-bg text-lit-text',
  };
</script>

<ul class="card divide-y divide-[color:var(--ds-border)]" aria-label="Pull requests in this drill">
  {#each batch.trays as t (t.tray)}
    {@const s = state_of(t.tray)}
    {@const bug = opened?.decoy_tray === t.tray}
    {@const pending = loading && !t.url}
    <li class="flex items-center gap-3 border-l-4 {compact ? 'px-3 py-2' : 'px-4 py-3'} {bug ? 'border-lit-border' : 'border-transparent'} {pending ? 'opacity-60' : ''}">
      {#if pending && building === t.tray}
        <span class="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-border border-t-[color:var(--ds-background-brand-bold)]" aria-hidden="true"></span>
      {:else if !opened && decisions && (decisions[t.tray] ?? 'none') !== 'none'}
        <Icon name="check" class="text-success-icon" />
      {:else}
        <Icon name="pr" class={bug ? 'text-lit-text' : 'text-subtlest'} />
      {/if}
      <div class="min-w-0 flex-1">
        {#if t.url}
          <a href={t.url} target="_top" class="font-medium" onclick={(e) => open_url(t.url as string, e)}>{t.title}</a>
        {:else}
          <span class="font-medium text-subtle">{t.title}</span>
        {/if}
        {#if current === t.tray}<span class="ml-2 text-sm text-subtle">(this one)</span>{/if}
        {#if !compact}<p class="text-sm text-subtle">{t.pr_id ? `#${t.pr_id} · ` : ''}{plural(t.files, 'file')} · {plural(t.lines, 'line')} of source</p>{/if}
      </div>
      {#if next === t.tray && t.url && current !== t.tray}
        <a href={t.url} target="_top" class="btn-primary no-underline hover:no-underline" onclick={(e) => open_url(t.url as string, e)}>Review next</a>
      {:else if !pending}
        <span class="lozenge {cls[s.look]}">{s.label}</span>
      {:else}
        <span class="text-sm text-subtlest">{building === t.tray ? 'Opening…' : 'Waiting'}</span>
      {/if}
    </li>
  {/each}
</ul>
