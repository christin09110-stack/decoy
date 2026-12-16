<script lang="ts">
  import { onMount } from 'svelte';
  import { enable_theme, module_key } from './lib/api';
  import Room from './components/Room.svelte';
  import TeamPage from './components/TeamPage.svelte';
  import PanelView from './components/PanelView.svelte';
  import HandCard from './components/HandCard.svelte';

  let key = $state<string | null>(null);

  // Nothing waits on the theme: the page renders with the light tokens and switches when the host answers.
  onMount(async () => {
    void enable_theme();
    key = await module_key();
  });
</script>

{#if key === 'decoy-room'}
  <Room />
{:else if key === 'decoy-drills'}
  <TeamPage />
{:else if key === 'decoy-panel'}
  <PanelView />
{:else if key === 'decoy-hand'}
  <HandCard />
{/if}
