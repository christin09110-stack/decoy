<script lang="ts">
  import type { open_reveal } from '../lib/api';
  import { long_date, plural } from '../lib/format';
  import Icon from './Icon.svelte';
  import LitDiff from './LitDiff.svelte';

  let { reveal, compact = false }: { reveal: open_reveal; compact?: boolean } = $props();
  const d = $derived(reveal.decoy);
  const bug = $derived(reveal.trays.find((t) => t.tray === reveal.decoy_tray));
  const verdict = $derived(bug?.verdict ?? 'missed');
  const merged = $derived(bug?.decision === 'merged');
  const headline = $derived(
    verdict === 'caught' ? 'You caught it' : verdict === 'sensed' ? 'Close: you asked for changes, but not on the bug' : merged ? 'You merged it' : 'You missed it',
  );
  const look = $derived(verdict === 'caught' ? { icon: 'check' as const, cls: 'text-success-icon' } : verdict === 'sensed' ? { icon: 'warning' as const, cls: 'text-warning-icon' } : { icon: 'cross' as const, cls: 'text-danger-icon' });
  const pr_no = $derived(reveal.trays.find((t) => t.tray === reveal.decoy_tray)?.url.match(/(\d+)$/)?.[1]);
  const clean = $derived(reveal.trays.filter((t) => t.kind === 'control'));
  const false_alarms = $derived(clean.filter((t) => t.verdict === 'false_alarm').length);
</script>

<section aria-labelledby="result-h" class={compact ? '' : 'mt-6'}>
  <div class="flex items-start gap-3">
    <Icon name={look.icon} class="mt-1.5 h-6 w-6 {look.cls}" />
    <div>
      <h2 id="result-h" class="{compact ? 'text-lg' : 'text-xl'} font-semibold">{headline}</h2>
      <p class="mt-1 max-w-copy text-subtle">
        {#if pr_no}Pull request #{pr_no}{:else}{bug?.title}{/if} had the bug. Kafka shipped it on {long_date(d.merged_on)} and found it
        <strong class="font-semibold text-text">{plural(d.days_to_fix, 'day')} later</strong>.
        {#if verdict === 'caught'}Your comment sits right on the code the fix changed.{:else if verdict === 'sensed'}None of your comments were near the lines that broke.{:else}Nothing you wrote was near the lines that broke.{/if}
      </p>
    </div>
  </div>

  <LitDiff files={d.lit} broken={d.broken} marks={d.your_lines} />
  <p class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-subtlest">
    <span class="inline-flex items-center gap-1.5"><span class="h-3 w-1 bg-lit-border"></span>Changed by the later fix</span>
    <span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full bg-link"></span>Your comment</span>
  </p>

  <p class="mt-4 max-w-copy">{d.bug_note}</p>
  <p class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
    <a href={d.key_url} target="_blank" rel="noreferrer">{d.key}</a>
    <a href={d.pr_url} target="_blank" rel="noreferrer">Original pull request</a>
    <a href={d.fix_url} target="_blank" rel="noreferrer">The fix</a>
  </p>

  {#if !compact}
    <div class="mt-6 border-t border-border pt-4">
      <p class="text-subtle">
        {#if false_alarms === 0}The other two were clean, and you let both through.{:else if false_alarms === 1}The other two were clean. You asked for changes on one of them: that counts as a false alarm.{:else}The other two were clean. You asked for changes on both: two false alarms.{/if}
      </p>
      {#if reveal.you.sittings > 1}
        <p class="mt-1 text-sm text-subtlest">All your drills so far: caught {reveal.you.hits.count} of {reveal.you.hits.of}, with {plural(reveal.you.false_alarms.count, 'false alarm')} in {reveal.you.false_alarms.of} clean pull requests.</p>
      {/if}
    </div>
    <details class="mt-4">
      <summary class="cursor-pointer text-sm text-subtle">Show what the fix changed</summary>
      <LitDiff files={d.fix_diff} broken={[]} marks={[]} scan={false} />
    </details>
  {/if}
</section>
