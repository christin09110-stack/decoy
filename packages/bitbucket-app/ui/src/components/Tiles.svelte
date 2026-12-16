<script lang="ts">
  // The signature: three pull requests, one of them hiding the bug. Decorative; the heading beside it says the same.
</script>

<div class="flex items-end gap-3" aria-hidden="true">
  {#each [0, 1, 2] as i (i)}
    {@const bug = i === 1}
    <div class="relative w-20 rounded-md border bg-surface p-2 shadow-sm {bug ? 'h-28 border-lit-border' : 'h-24 border-border'}">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" class={bug ? 'text-lit-text' : 'text-subtlest'}><circle cx="4" cy="3.5" r="1.6" /><circle cx="4" cy="12.5" r="1.6" /><circle cx="12" cy="12.5" r="1.6" /><path d="M4 5.1v5.8M12 10.9V6.5a2 2 0 0 0-2-2H7.5" /></svg>
      <div class="mt-2 space-y-1.5">
        <div class="h-1.5 w-12 rounded-full bg-neutral"></div>
        <div class="h-1.5 w-9 rounded-full bg-neutral"></div>
        <div class="h-1.5 rounded-full {bug ? 'w-14 bg-lit-border' : 'w-11 bg-neutral'}"></div>
        <div class="h-1.5 w-8 rounded-full bg-neutral"></div>
      </div>
      {#if bug}<span class="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-lit-border text-sm font-bold text-inverse">?</span>{/if}
    </div>
  {/each}
</div>
