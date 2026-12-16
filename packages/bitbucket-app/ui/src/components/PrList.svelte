<script lang="ts">
  // The three pull requests, as a plain list that looks like Bitbucket's own.
  import type { batch_view, open_reveal } from '../lib/api';
  import { open_url } from '../lib/api';
  import { plural } from '../lib/format';
  import Icon from './Icon.svelte';
  import Lozenge from './Lozenge.svelte';

  type row_state = { label: string; look: 'default' | 'success' | 'removed' | 'moved' | 'inprogress' };
  let { batch, decisions = null, opened = null }: { batch: batch_view; decisions?: Record<string, string> | null; opened?: open_reveal | null } = $props();

  const state_of = (tray: string): row_state => {
    const r = opened?.trays.find((t) => t.tray === tray);
    if (r) {
      if (r.kind === 'decoy') return { label: r.verdict === 'caught' ? 'Bug caught' : 'Had the bug', look: r.verdict === 'caught' ? 'success' : 'removed' };
      return r.verdict === 'false_alarm' ? { label: 'Clean · false alarm', look: 'moved' } : { label: 'Clean', look: 'success' };
    }
    const d = decisions?.[tray];
    if (d === 'approved') return { label: 'Approved', look: 'success' };
    if (d === 'changes_requested') return { label: 'Changes requested', look: 'moved' };
    if (d === 'merged') return { label: 'Merged', look: 'inprogress' };
    return { label: 'To review', look: 'default' };
  };
</script>

<ul class="card divide-y divide-[color:var(--ds-border)]" aria-label="Pull requests in this drill">
  {#each batch.trays as t (t.tray)}
    {@const s = state_of(t.tray)}
    {@const lit = opened?.decoy_tray === t.tray}
    <li class="flex items-center gap-3 px-4 py-3 {lit ? 'bg-lit-bg' : ''}">
      <Icon name="pr" class={lit ? 'text-lit-text' : 'text-subtlest'} />
      <div class="min-w-0 flex-1">
        {#if t.url}
          <a href={t.url} target="_top" class="block truncate font-medium" onclick={(e) => open_url(t.url as string, e)}>{t.title}</a>
        {:else}
          <span class="block truncate font-medium text-subtle">{t.title}</span>
        {/if}
        <p class="text-sm {lit ? 'text-subtle' : 'text-subtlest'}">{t.pr_id ? `#${t.pr_id} · ` : ''}{plural(t.files, 'file')} · {plural(t.lines, 'line')} of source</p>
      </div>
      {#if t.url || opened}<Lozenge appearance={s.look}>{s.label}</Lozenge>{:else}<span class="skeleton h-4 w-16"></span>{/if}
    </li>
  {/each}
</ul>
