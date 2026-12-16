<script lang="ts">
  // The diff in Bitbucket's own colours. Lines the later fix changed get a magenta bar and a "fixed later" label
  // (magenta means only "the bug"). Long lines wrap, so nothing is clipped. One scan line passes over it on first
  // appearance, skipped under reduced motion.
  import type { comment_position, parsed_file } from '@decoy/core';

  let { files, broken, marks, scan = true }: { files: readonly parsed_file[]; broken: readonly { path: string; line: number }[]; marks: readonly comment_position[]; scan?: boolean } = $props();
  const lit = (path: string, n: number | null) => n !== null && broken.some((b) => b.path === path && b.line === n);
  const mine = (path: string, n: number | null) => n !== null && marks.some((m) => m.side === 'new' && m.path === path && m.line === n);
</script>

{#each files as f (f.path)}
  <figure class="card relative mt-3 overflow-hidden">
    <figcaption class="break-all border-b border-border bg-sunken px-3 py-2 font-mono text-sm text-subtle">{f.path}</figcaption>
    {#if scan}<div class="animate-sweep pointer-events-none absolute inset-x-0 z-10 h-px bg-lit-border" aria-hidden="true"></div>{/if}
    <table class="w-full table-fixed border-collapse font-mono text-sm leading-5">
      <colgroup><col class="w-14" /><col class="w-6" /><col /></colgroup>
      <tbody>
        {#each f.rows as r, i (i)}
          {#if r.kind === 'hunk'}
            <tr><td colspan="3" class="truncate bg-sunken px-3 py-0.5 text-subtle">{r.header.replace(/^@@[^@]*@@\s?/, '') || '…'}</td></tr>
          {:else}
            {@const is_lit = r.kind === 'add' && lit(f.path, r.new_no)}
            <tr class={r.kind === 'add' ? 'bg-added-bg' : r.kind === 'del' ? 'bg-removed-bg' : ''}>
              <td class="select-none border-l-4 pr-2 text-right align-top {is_lit ? 'border-lit-border font-semibold text-text' : r.kind === 'context' ? 'border-transparent text-subtle' : 'border-transparent text-text'}">{r.new_no ?? ''}</td>
              <td class="select-none text-center align-top text-subtle">
                {#if mine(f.path, r.new_no)}<span class="inline-block h-2 w-2 rounded-full bg-link" title="Your comment"></span><span class="sr-only">Your comment.</span>{:else}{r.kind === 'add' ? '+' : r.kind === 'del' ? '−' : ''}{/if}
              </td>
              <td class="whitespace-pre-wrap break-words pr-3 align-top {is_lit ? 'font-semibold' : ''}">{#if is_lit}<span class="sr-only">Changed by the later fix: </span>{/if}{r.text}{#if is_lit}<span class="mt-0.5 block w-fit whitespace-nowrap rounded-sm bg-lit-bg px-1 font-sans text-xs font-bold uppercase text-lit-text sm:ml-2 sm:mt-0 sm:inline">fixed later</span>{/if}</td>
            </tr>
          {/if}
        {/each}
      </tbody>
    </table>
  </figure>
{/each}
