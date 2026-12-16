<script lang="ts">
  import type { open_reveal } from '../lib/api';
  import { long_date, plural } from '../lib/format';
  import Icon from './Icon.svelte';
  import Baseline from './Baseline.svelte';
  import LitDiff from './LitDiff.svelte';

  let { reveal, compact = false, heading_id = 'result-h' }: { reveal: open_reveal; compact?: boolean; heading_id?: string } = $props();
  let show_fix = $state(false);
  const d = $derived(reveal.decoy);
  const bug = $derived(reveal.trays.find((t) => t.tray === reveal.decoy_tray));
  const verdict = $derived(bug?.verdict ?? 'missed');
  const merged = $derived(bug?.decision === 'merged');
  const headline = $derived(
    verdict === 'caught' ? 'You caught it' : verdict === 'commented_approved' ? 'Close: you commented on the bug, then approved it' : verdict === 'sensed' ? 'Close: you asked for changes, but not on the bug' : merged ? 'You merged it' : 'You missed it',
  );
  const look = $derived(verdict === 'caught' ? { icon: 'check' as const, cls: 'text-success-icon' } : verdict === 'sensed' || verdict === 'commented_approved' ? { icon: 'warning' as const, cls: 'text-warning-icon' } : { icon: 'cross' as const, cls: 'text-danger-icon' });
  const pr_no = $derived(bug?.url.match(/(\d+)$/)?.[1]);
  const false_alarms = $derived(reveal.trays.filter((t) => t.kind === 'control' && t.verdict === 'false_alarm').length);
  const score = $derived(`${verdict === 'caught' ? 'Bug caught' : 'Bug missed'} · ${false_alarms === 0 ? 'no false alarms' : plural(false_alarms, 'false alarm')}`);
</script>

<section aria-labelledby={heading_id}>
  <div class="flex items-start gap-3">
    <Icon name={look.icon} class="mt-1 h-7 w-7 {look.cls}" />
    <div class="min-w-0">
      <h2 id={heading_id} class="{compact ? 'text-lg' : 'text-2xl'} font-semibold">{headline}</h2>
      <p class="mt-1 font-semibold text-subtle">{score}</p>
      <p class="mt-2 max-w-copy">
        {#if pr_no}Pull request #{pr_no}{:else}{bug?.title}{/if} had the bug.
        {#if verdict === 'caught'}Your comment sits on the code the fix changed, and you asked for changes.{:else if verdict === 'commented_approved'}Your comment sits on the code the fix changed, but you approved it, so it would have shipped.{#if d.kafka_review} That's what Kafka's reviewers did too.{/if}{:else if verdict === 'sensed'}You were suspicious, but none of your comments were within three lines of the lines that broke.{:else}Nothing you wrote was within three lines of the lines that broke.{/if}
      </p>
    </div>
  </div>

  <Baseline {reveal} />

  <h3 class="mt-6 font-semibold">Where the bug was</h3>
  <LitDiff files={d.lit} broken={d.broken} marks={d.your_lines} />

  <h3 class="mt-5 font-semibold">What went wrong</h3>
  <p class="mt-1 max-w-copy">{d.bug_note}</p>
  <div class="mt-4 flex flex-wrap items-center gap-2">
    <button class="btn-default" aria-expanded={show_fix} onclick={() => (show_fix = !show_fix)}>{show_fix ? 'Hide the fix' : 'Show the fix'}</button>
    {#if d.key_url}<a class="btn-subtle no-underline hover:no-underline" href={d.key_url} target="_blank" rel="noreferrer">{d.key}</a>{:else}<span class="px-2 text-subtle">{d.key}</span>{/if}
    {#if d.pr_url}<a class="btn-subtle no-underline hover:no-underline" href={d.pr_url} target="_blank" rel="noreferrer">{d.kafka_review || d.pr ? 'Original pull request' : 'Original commit'}</a>{/if}
  </div>
  {#if show_fix}
    <p class="mt-3 text-subtle">{d.fix_subject.replace(/\s*\(#\d+\)\s*$/, '')}, merged {long_date(d.fixed_on)}.{#if d.fix_url} <a href={d.fix_url} target="_blank" rel="noreferrer">{d.kafka_review ? 'Open on GitHub' : 'Open the fix'}</a>{/if}</p>
    <LitDiff files={d.fix_diff} broken={[]} marks={[]} scan={false} />
  {/if}

  {#if !compact && reveal.you.sittings > 1}
    <p class="mt-6 text-subtle">All your drills so far: you caught {reveal.you.hits.count} of {reveal.you.hits.of} {reveal.you.hits.of === 1 ? 'bug' : 'bugs'} and raised {plural(reveal.you.false_alarms.count, 'false alarm')}.</p>
  {/if}
</section>
