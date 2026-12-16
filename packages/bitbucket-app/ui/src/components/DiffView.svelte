<script lang="ts">
  import type { comment_position, parsed_file } from '@decoy/core';

  let { files, broken, marks, scan }: { files: readonly parsed_file[]; broken: readonly { path: string; line: number }[]; marks: readonly comment_position[]; scan: boolean } = $props();

  const is_broken = (path: string, n: number | null) => n !== null && broken.some((b) => b.path === path && b.line === n);
  const has_mark = (path: string, n: number | null) => n !== null && marks.some((m) => m.side === 'new' && m.path === path && m.line === n);
  let height = $state(400);
</script>

{#each files as f (f.path)}
  <figure class="relative mt-3 overflow-hidden border border-rule bg-well" bind:clientHeight={height} style="--sweep-to: {height}px">
    <figcaption class="border-b border-rule bg-panel px-3 py-2 font-mono text-small">{f.path}</figcaption>
    {#if scan}<div class="animate-sweep pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 bg-cobalt shadow-[0_0_12px_2px_rgb(var(--cobalt)/0.6)]" aria-hidden="true"></div>{/if}
    <div class="overflow-x-auto" tabindex="0" role="region" aria-label="Diff of {f.path}">
      <table class="w-full border-collapse font-mono text-[0.8125rem] leading-6">
        <tbody>
          {#each f.rows as r, i (i)}
            {#if r.kind === 'hunk'}
              <tr><td colspan="4" class="bg-panel/60 px-3 text-muted">{r.header}</td></tr>
            {:else}
              {@const lit = r.kind === 'add' && is_broken(f.path, r.new_no)}
              {@const mine = has_mark(f.path, r.new_no)}
              <tr class={lit ? 'bg-threat-wash' : ''}>
                <td class="w-1 p-0 {lit ? 'bg-threat' : ''}" aria-hidden="true"></td>
                <td class="w-12 select-none pr-2 text-right text-muted num">{r.new_no ?? ''}</td>
                <td class="w-5 select-none text-center {r.kind === 'add' ? 'text-clear' : r.kind === 'del' ? 'text-threat' : 'text-muted'}">
                  {#if mine}<span class="inline-block h-2.5 w-2.5 rotate-45 bg-mark" title="Your comment"></span><span class="sr-only">Your comment.</span>{:else}{r.kind === 'add' ? '+' : r.kind === 'del' ? '−' : ''}{/if}
                </td>
                <td class="whitespace-pre pr-4 {r.kind === 'del' ? 'text-muted line-through decoration-1' : ''}">{#if lit}<span class="sr-only">Later fixed: </span>{/if}{r.text}</td>
              </tr>
            {/if}
          {/each}
        </tbody>
      </table>
    </div>
  </figure>
{/each}
