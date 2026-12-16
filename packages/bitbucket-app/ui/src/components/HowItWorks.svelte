<script lang="ts">
  import { copy, KAFKA_VIEW } from '../lib/source';
  import type { source_view } from '../lib/source';

  let { onpick = null, source = KAFKA_VIEW, drills = 9 }: { onpick?: ((drill: number) => void) | null; source?: source_view; drills?: number } = $props();
  const text = $derived(copy(source));
</script>

<details class="mt-10 border-t border-border pt-4">
  <summary class="cursor-pointer font-medium">How it works</summary>
  <ul class="mt-3 max-w-copy list-disc space-y-2 pl-5 text-subtle">
    <li>{text.history} One of them later needed a bug fix; the other two never did. You're not told which.</li>
    <li>You catch it if you comment within three lines of the code the fix changed and ask for changes. Commenting on it and then approving doesn't count, because it would still have shipped. Asking for changes on a clean pull request counts as a false alarm.</li>
    {#if source.kafka}
      <li>Why bother: across 39 small Kafka changes that later needed a fix, reviewers approved 21 without a comment within three lines of the bug. Of the 18 that did get a comment there, only 4 comments were about the defect. The same check on Apache Flink and Apache Spark finds 14 of 20 and 83 of 130.</li>
    {/if}
    <li>Only you see your results. Your team sees totals, and only once three people have finished a drill. Comment text is never stored.</li>
    <li>Drill pull requests live in a separate <code class="font-mono text-sm">{source.sandbox}</code> repository and never merge into anything that ships.</li>
  </ul>
  {#if onpick}
    <div class="mt-4 flex flex-wrap items-center gap-2">
      <span class="text-subtle">Sit a particular drill:</span>
      {#each Array.from({ length: drills }, (_, i) => i + 1) as n (n)}<button class="btn-subtle h-7 px-2" aria-label="Sit drill {n}" onclick={() => onpick?.(n)}>{n}</button>{/each}
    </div>
  {/if}
</details>
