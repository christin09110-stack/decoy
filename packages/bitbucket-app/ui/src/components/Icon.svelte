<script lang="ts">
  // A few 16px glyphs in the Atlassian icon style. Decorative: the words next to them carry the meaning.
  let { name, class: cls = '' }: { name: 'check' | 'cross' | 'warning' | 'info' | 'pr' | 'search'; class?: string } = $props();
</script>

<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" class="shrink-0 {cls}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  {#if name === 'check'}<circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" /><path d="M5 8.2l2 2 4-4.4" stroke="var(--ds-surface)" />
  {:else if name === 'cross'}<circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" /><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="var(--ds-surface)" />
  {:else if name === 'warning'}<path d="M8 1.5L15 14H1L8 1.5z" fill="currentColor" stroke="none" /><path d="M8 6v3.5M8 11.6v.1" stroke="var(--ds-surface)" />
  {:else if name === 'info'}<circle cx="8" cy="8" r="7" fill="currentColor" stroke="none" /><path d="M8 7.2V11M8 4.9v.1" stroke="var(--ds-surface)" />
  {:else if name === 'pr'}<circle cx="4" cy="3.5" r="1.6" /><circle cx="4" cy="12.5" r="1.6" /><circle cx="12" cy="12.5" r="1.6" /><path d="M4 5.1v5.8M12 10.9V6.5a2 2 0 0 0-2-2H7.5M9 3l-1.5 1.5L9 6" />
  {:else if name === 'search'}<circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" />
  {/if}
</svg>
