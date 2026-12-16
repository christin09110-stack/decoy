<script lang="ts">
  // The result's signature: the same change through three reviews. You; Kafka's own reviewers, who saw it for real
  // with no hint; and Claude Code over the same pull request text. Then how long the bug lived.
  import type { open_reveal } from '../lib/api';
  import { long_date, plural } from '../lib/format';
  import Icon from './Icon.svelte';

  let { reveal }: { reveal: open_reveal } = $props();
  const d = $derived(reveal.decoy);
  const you = $derived(reveal.trays.find((t) => t.tray === reveal.decoy_tray)?.verdict === 'caught');
  const k = $derived(d.kafka_review);
  const kafka = $derived(
    k.comment_about_the_bug === 'Yes'
      ? { mark: 'warning' as const, cls: 'text-warning-icon', text: 'Commented on the bug, then approved it' }
      : k.comment_near_broken_lines
        ? { mark: 'warning' as const, cls: 'text-warning-icon', text: 'Commented near it, not about it, and approved' }
        : { mark: 'cross' as const, cls: 'text-danger-icon', text: 'No comment near it; approved' },
  );
  // Log scale so 4 days and 946 days both read: 4 days is a short bar, 946 nearly full.
  const width = $derived(Math.round(12 + 88 * Math.min(1, Math.log(d.days_to_fix + 1) / Math.log(1000))));
</script>

<div class="card mt-5 overflow-hidden" role="group" aria-label="How this change was reviewed">
  <dl class="divide-y divide-[color:var(--ds-border)]">
    <div class="grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-3 px-4 py-2.5">
      <dt class="font-semibold">You</dt>
      <dd class="flex items-center gap-2">
        <Icon name={you ? 'check' : 'cross'} class={you ? 'text-success-icon' : 'text-danger-icon'} />{you ? 'Caught it' : 'Missed it'}
      </dd>
    </div>
    <div class="grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-3 px-4 py-2.5">
      <dt class="font-semibold">Kafka's reviewers<span class="block text-sm font-normal text-subtle">{plural(k.approvers, 'approval')}, {plural(k.inline_comments, 'comment')}</span></dt>
      <dd class="flex items-center gap-2"><Icon name={kafka.mark} class={kafka.cls} />{kafka.text}</dd>
    </div>
    {#if d.agent}
      <div class="grid grid-cols-[minmax(0,10rem)_1fr] items-center gap-3 px-4 py-2.5">
        <dt class="font-semibold">Claude Code<span class="block text-sm font-normal text-subtle">same three pull requests</span></dt>
        <dd class="flex items-center gap-2">
          <Icon name={d.agent.caught === d.agent.runs ? 'check' : d.agent.caught === 0 ? 'cross' : 'warning'} class={d.agent.caught === d.agent.runs ? 'text-success-icon' : d.agent.caught === 0 ? 'text-danger-icon' : 'text-warning-icon'} />
          Caught it in {d.agent.caught} of {d.agent.runs} runs
        </dd>
      </div>
    {/if}
  </dl>
  <div class="border-t border-border bg-sunken px-4 py-3">
    <div class="flex items-center gap-3">
      <span class="shrink-0 text-sm text-subtle">Shipped {long_date(d.merged_on)}</span>
      <div class="relative h-2 flex-1 rounded-full bg-neutral" aria-hidden="true">
        <div class="absolute inset-y-0 left-0 rounded-full bg-lit-border" style="width: {width}%"></div>
      </div>
      <span class="shrink-0 text-sm font-semibold">Found {plural(d.days_to_fix, 'day')} later</span>
    </div>
  </div>
</div>
