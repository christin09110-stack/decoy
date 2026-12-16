<script lang="ts">
  // The result's signature: the same change through three reviews. You; Kafka's own reviewers, who saw it for real
  // (Kafka's library only: a team library has no review record, so that row is left out)
  // with no hint; and Claude Code over the same pull request text. Then how long the bug lived.
  import type { open_reveal } from '../lib/api';
  import { long_date, plural } from '../lib/format';
  import Icon from './Icon.svelte';

  let { reveal }: { reveal: open_reveal } = $props();
  const d = $derived(reveal.decoy);
  const yv = $derived(reveal.trays.find((t) => t.tray === reveal.decoy_tray)?.verdict);
  const you = $derived(
    yv === 'caught'
      ? { mark: 'check' as const, cls: 'text-success-icon', text: 'Caught it' }
      : yv === 'commented_approved'
        ? { mark: 'warning' as const, cls: 'text-warning-icon', text: 'Commented on the bug, then approved it' }
        : { mark: 'cross' as const, cls: 'text-danger-icon', text: 'Missed it' },
  );
  const k = $derived(d.kafka_review);
  const kafka = $derived(
    !k
      ? null
      : k.comment_about_the_bug === 'Yes'
      ? { mark: 'warning' as const, cls: 'text-warning-icon', text: 'Commented on the bug, then approved it' }
      : k.comment_near_broken_lines
        ? { mark: 'warning' as const, cls: 'text-warning-icon', text: 'Commented near it, not about it, and approved' }
        : { mark: 'cross' as const, cls: 'text-danger-icon', text: 'No comment near it; approved' },
  );
  // A labelled log scale from 1 day to 3 years, so 4 days and 946 days both read honestly.
  const MAX = 1095;
  const pos = (days: number) => Math.min(100, (100 * Math.log(Math.max(1, days))) / Math.log(MAX));
  const width = $derived(Math.max(2, pos(d.days_to_fix)));
  const ticks = [
    { days: 7, label: '1 week' },
    { days: 30, label: '1 month' },
    { days: 365, label: '1 year' },
    { days: MAX, label: '3 years' },
  ];
</script>

<div class="card mt-5 overflow-hidden" role="group" aria-label="How this change was reviewed">
  <dl class="divide-y divide-[color:var(--ds-border)]">
    <div class="grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-3 px-4 py-2.5">
      <dt class="font-semibold">You</dt>
      <dd class="flex items-center gap-2">
        <Icon name={you.mark} class={you.cls} />{you.text}
      </dd>
    </div>
    {#if k && kafka}
      <div class="grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-3 px-4 py-2.5">
        <dt class="font-semibold">Kafka's reviewers<span class="block text-sm font-normal text-subtle">{plural(k.approvers, 'approval')}, {plural(k.inline_comments, 'comment')}</span></dt>
        <dd class="flex items-center gap-2"><Icon name={kafka.mark} class={kafka.cls} />{kafka.text}</dd>
      </div>
    {/if}
    {#if d.agent}
      <div class="grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-3 px-4 py-2.5">
        <dt class="font-semibold">Claude Code<span class="block text-sm font-normal text-subtle">told one of the three had a bug</span></dt>
        <dd class="flex items-center gap-2">
          <Icon name={d.agent.caught === d.agent.runs ? 'check' : d.agent.caught === 0 ? 'cross' : 'warning'} class={d.agent.caught === d.agent.runs ? 'text-success-icon' : d.agent.caught === 0 ? 'text-danger-icon' : 'text-warning-icon'} />
          Caught it in {d.agent.caught} of {d.agent.runs} runs
        </dd>
      </div>
    {/if}
  </dl>
  <div class="border-t border-border bg-sunken px-4 py-3">
    <p class="text-sm"><span class="text-subtle">Shipped {long_date(d.merged_on)}.</span> <strong>Found {plural(d.days_to_fix, 'day')} later.</strong></p>
    <div class="relative mt-2 h-2 rounded-full bg-neutral" aria-hidden="true">
      <div class="absolute inset-y-0 left-0 rounded-full bg-lit-border" style="width: {width}%"></div>
    </div>
    <div class="relative mt-1 h-4 text-xs text-subtle" aria-hidden="true">
      {#each ticks as t (t.days)}<span class="absolute -translate-x-full whitespace-nowrap" style="left: {pos(t.days)}%">{t.label}</span>{/each}
    </div>
  </div>
</div>
