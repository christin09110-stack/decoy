<script lang="ts">
  import type { open_reveal } from '../lib/api';
  import { basename, list_and, long_date, plural, verdict_word } from '../lib/format';
  import DiffView from './DiffView.svelte';
  import Gauges from './Gauges.svelte';
  import Mark from './Mark.svelte';

  let { reveal, compact = false }: { reveal: open_reveal; compact?: boolean } = $props();

  const d = $derived(reveal.decoy);
  const decoy = $derived(reveal.trays.find((t) => t.tray === reveal.decoy_tray));
  const verdict = $derived(decoy?.verdict ?? 'missed');
  const controls = $derived(reveal.trays.filter((t) => t.kind === 'control'));
  const near = $derived(decoy?.near_lines ?? []);
  const merged = $derived(decoy?.decision === 'merged');

  const lead = $derived(
    verdict === 'caught'
      ? `You caught it. Your comment ${near.length === 1 ? `near line ${near[0]}` : `near lines ${list_and(near)}`} sits on code the fix later changed.`
      : verdict === 'sensed'
        ? 'You sensed it. You asked for changes, but none of your comments sat near the lines that broke.'
        : merged
          ? 'You merged it. In a real repository this would have shipped the bug.'
          : 'You missed it. You approved it, and nothing you wrote sat near the lines that broke.',
  );

  const kafka_line = $derived(
    d.kafka_review.comment_near_broken_lines
      ? `Apache’s reviewers: ${plural(d.kafka_review.approvers, 'approval')}. A reviewer did comment within three lines of the code that broke, and it shipped anyway.`
      : `Apache’s reviewers: ${plural(d.kafka_review.approvers, 'approval')}, and no comment within three lines of the code that broke.`,
  );

  const files = $derived(reveal.position.your_files);
  const dealer_line = $derived(
    `The bug sat in file ${reveal.position.index} of ${reveal.position.of}. ` +
      (files.length === 0 ? 'You left no inline comments on this tray.' : `Your comments were on ${files.length === 1 ? 'file' : 'files'} ${list_and(files)}.`),
  );
  const broken_files = $derived([...new Set(d.broken.map((b) => basename(b.path)))]);
</script>

<section class="mt-10 {compact ? '' : 'border-t border-rule pt-8'}" aria-labelledby="reveal-h">
  <p class="eyebrow">Reveal</p>
  <h2 id="reveal-h" class="mt-2 font-display text-headline font-semibold" style="font-stretch: 94%">
    Tray {reveal.decoy_tray} was the decoy.
  </h2>
  <p class="mt-3 flex max-w-measure items-start gap-2 text-lead">
    <span class="mt-1.5"><Mark verdict={verdict} /></span>
    <span><strong class="font-semibold">{verdict_word[verdict]}.</strong> {lead.replace(/^You (caught|sensed|missed|merged) it\. /, '')}</span>
  </p>

  <dl class="mt-6 grid max-w-3xl grid-cols-2 gap-x-6 gap-y-4 border-y border-rule py-4 sm:grid-cols-4">
    <div>
      <dt class="eyebrow">Shipped in Kafka</dt>
      <dd class="mt-1 num text-small">{long_date(d.merged_on)}<br /><a href={d.pr_url} target="_blank" rel="noreferrer">apache/kafka #{d.pr}</a></dd>
    </div>
    <div>
      <dt class="eyebrow">Bug</dt>
      <dd class="mt-1 num text-small"><a href={d.key_url} target="_blank" rel="noreferrer">{d.key}</a></dd>
    </div>
    <div>
      <dt class="eyebrow">Fixed</dt>
      <dd class="mt-1 num text-small">{long_date(d.fixed_on)}<br /><a href={d.fix_url} target="_blank" rel="noreferrer">{d.fix_pr ? `apache/kafka #${d.fix_pr}` : 'the fix commit'}</a></dd>
    </div>
    <div>
      <dt class="eyebrow">Found</dt>
      <dd class="mt-1 font-display text-title font-semibold num">{plural(d.days_to_fix, 'day')} later</dd>
    </div>
  </dl>

  <div class="mt-8">
    <h3 class="font-display text-lead font-semibold">What you reviewed, with the lines the fix changed</h3>
    <p class="mt-1 max-w-measure text-small text-muted">
      <span class="mr-1 inline-block h-3 w-1 translate-y-0.5 bg-threat" aria-hidden="true"></span>Later fixed
      <span class="ml-4 mr-1 inline-block h-2.5 w-2.5 translate-y-px rotate-45 bg-mark" aria-hidden="true"></span>Your comment
      · {list_and(broken_files)}
    </p>
    <DiffView files={d.diff} broken={d.broken} marks={d.your_lines} scan={true} />
  </div>

  <div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,62ch)_1fr]">
    <div class="space-y-3">
      <p><strong class="font-semibold">What broke.</strong> {d.bug_note}</p>
      <p class="text-muted">{kafka_line}</p>
      <p class="text-muted">{dealer_line}</p>
    </div>
    <div>
      <p class="eyebrow">The clean trays</p>
      <ul class="mt-2 space-y-2">
        {#each controls as c (c.tray)}
          <li class="flex items-start gap-2 text-small">
            <span class="mt-0.5"><Mark verdict={c.verdict} /></span>
            <span>
              <strong class="font-semibold">Tray {c.tray}: {verdict_word[c.verdict]}.</strong>
              {c.verdict === 'false_alarm' ? 'You asked for changes on a change nothing later fixed.' : 'Nothing in it was later fixed.'}
            </span>
          </li>
        {/each}
      </ul>
    </div>
  </div>

  <details class="mt-6 max-w-4xl border-t border-rule pt-4">
    <summary class="cursor-pointer font-medium">What the fix changed ({d.fix_subject.replace(/\s*\(#\d+\)\s*$/, '')})</summary>
    <DiffView files={d.fix_diff} broken={[]} marks={[]} scan={false} />
  </details>

  <Gauges title="Your record" gauges={reveal.you} decoys={reveal.you.sittings} />
</section>
