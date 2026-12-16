<script lang="ts">
  import type { Snippet } from 'svelte';
  let { appearance = 'default', children }: { appearance?: 'default' | 'success' | 'removed' | 'moved' | 'inprogress'; children: Snippet } = $props();
  const cls = $derived(
    { default: 'bg-neutral text-subtle', success: 'bg-success-bg text-success-text', removed: 'bg-danger-bg text-danger-text', moved: 'bg-warning-bg text-warning-text', inprogress: 'bg-info-bg text-info-text' }[appearance],
  );
</script>

<span class="lozenge {cls}">{@render children()}</span>
