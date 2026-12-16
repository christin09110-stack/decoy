<script lang="ts">
  import { api } from '../lib/api';
  import type { author_view, room_data } from '../lib/api';
  import { long_date } from '../lib/format';

  let { author, onchange }: { author: author_view; onchange: (r: room_data) => void } = $props();
  let busy = $state(false);
  let error = $state<string | null>(null);

  const toggle = async () => {
    busy = true;
    try {
      onchange(await api.volunteer());
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = false;
    }
  };
</script>

<section class="mt-10 max-w-measure" aria-labelledby="author-h">
  <h3 id="author-h" class="font-display text-lead font-semibold">Drill author</h3>
  {#if author.is_you}
    <p class="mt-1 text-muted">You are the drill author until {long_date(author.until ?? '')}. Drill pull requests are opened in your name, and you sit no drills until then.</p>
    <button class="btn-quiet mt-3" onclick={toggle} disabled={busy}>Stand down</button>
  {:else if author.active}
    <p class="mt-1 text-muted">A colleague is drill author until {long_date(author.until ?? '')}. Drill pull requests are opened in their name, like any other change.</p>
  {:else}
    <p class="mt-1 text-muted">
      Nobody this fortnight, so drill pull requests show Decoy as their author. When a teammate volunteers, drills are opened in their
      name instead and the author line gives nothing away. The volunteer sits no drills while it lasts.
    </p>
    <button class="btn-quiet mt-3" onclick={toggle} disabled={busy}>{busy ? 'Signing you up…' : 'Volunteer for a fortnight'}</button>
  {/if}
  {#if error}<p class="mt-2 text-small" role="alert">{error}</p>{/if}
</section>
