<script lang="ts">
  import { onMount } from 'svelte';
  import { api } from '../lib/api';
  import type { team_view } from '../lib/api';
  import TeamPanel from './TeamPanel.svelte';
  import Rules from './Rules.svelte';

  let team = $state<team_view | null>(null);
  let error = $state<string | null>(null);
  onMount(async () => {
    try {
      team = await api.team();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  });
</script>

<main class="mx-auto max-w-room px-5 pb-16 pt-8 sm:px-8">
  <p class="eyebrow">Decoy</p>
  {#if team}
    <TeamPanel {team} standalone={true} />
    <p class="mt-8 max-w-measure text-small text-muted">To sit a drill, open any repository and choose Decoy in its menu.</p>
    <Rules />
  {:else if error}
    <p class="mt-4 border-l-2 border-threat pl-3" role="alert">{error}</p>
  {:else}
    <p class="mt-4 text-muted">Counting…</p>
  {/if}
</main>
