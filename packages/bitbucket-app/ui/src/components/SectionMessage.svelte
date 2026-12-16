<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  let { appearance = 'information', title = '', children }: { appearance?: 'information' | 'success' | 'warning' | 'error'; title?: string; children: Snippet } = $props();
  const look = $derived(
    {
      information: { bg: 'bg-info-bg', icon: 'info' as const, ic: 'text-info-icon' },
      success: { bg: 'bg-success-bg', icon: 'check' as const, ic: 'text-success-icon' },
      warning: { bg: 'bg-warning-bg', icon: 'warning' as const, ic: 'text-warning-icon' },
      error: { bg: 'bg-danger-bg', icon: 'cross' as const, ic: 'text-danger-icon' },
    }[appearance],
  );
</script>

<div class="flex gap-3 rounded {look.bg} p-4" role={appearance === 'error' ? 'alert' : 'status'}>
  <Icon name={look.icon} class="mt-0.5 {look.ic}" />
  <div class="min-w-0">
    {#if title}<p class="font-semibold">{title}</p>{/if}
    <div class={title ? 'mt-1' : ''}>{@render children()}</div>
  </div>
</div>
