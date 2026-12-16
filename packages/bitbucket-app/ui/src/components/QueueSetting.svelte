<script lang="ts">
  import { api } from '../lib/api';
  import type { room_data } from '../lib/api';

  let { dealing, onchange }: { dealing: { on: boolean; changed_at: string }; onchange: (r: room_data) => void } = $props();
  let busy = $state(false);
  let error = $state<string | null>(null);

  const flip = async () => {
    busy = true;
    try {
      onchange(await api.dealing(!dealing.on));
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  };
</script>

<section class="mt-14 border-t border-rule pt-8" aria-labelledby="queue-h"><div class="max-w-measure">
  <h2 id="queue-h" class="font-display text-title font-semibold">Drills in the review queue</h2>
  {#if dealing.on}
    <p class="mt-2 text-muted">
      On. Once a fortnight Decoy deals each member of this workspace one batch, with them as reviewer, so drills arrive among
      their normal pull requests. Nobody is told which batch is which until they decide.
    </p>
    <button class="btn-quiet mt-3" onclick={flip} disabled={busy}>Stop dealing</button>
  {:else}
    <p class="mt-2 text-muted">
      Off. Turn it on and Decoy deals each member of this workspace one batch a fortnight, with them as reviewer, so drills
      arrive among their normal pull requests instead of on request.
    </p>
    <button class="btn-quiet mt-3" onclick={flip} disabled={busy}>{busy ? 'Turning on…' : 'Deal drills into the queue'}</button>
  {/if}
  {#if error}<p class="mt-2 text-small" role="alert">{error}</p>{/if}
</div></section>
