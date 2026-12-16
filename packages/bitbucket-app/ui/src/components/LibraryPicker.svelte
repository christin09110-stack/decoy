<script lang="ts">
  // Which project's past bugs to drill on. A plain radio group; the first library (Kafka) is the default.
  import type { library_choice } from '../lib/api';

  let { libraries, value, onpick }: { libraries: library_choice[]; value: string; onpick: (id: string) => void } = $props();
</script>

<fieldset class="mt-5">
  <legend class="font-semibold">Drills from</legend>
  <div class="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
    {#each libraries as l (l.id)}
      <label class="flex cursor-pointer items-center gap-2">
        <input type="radio" name="decoy-library" class="h-4 w-4 cursor-pointer" style="accent-color: var(--ds-background-brand-bold)" value={l.id} checked={l.id === value} onchange={() => onpick(l.id)} />
        <span>{l.name} · {l.drills} drills</span>
      </label>
    {/each}
  </div>
</fieldset>
