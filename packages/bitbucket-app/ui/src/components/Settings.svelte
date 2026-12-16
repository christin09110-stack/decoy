<script lang="ts">
  import { api } from '../lib/api';
  import type { author_view, room_data } from '../lib/api';
  import { long_date } from '../lib/format';

  let { dealing, author, onchange }: { dealing: { on: boolean }; author: author_view; onchange: (r: room_data) => void } = $props();
  let busy = $state<string | null>(null);
  let error = $state<string | null>(null);

  const act = async (what: 'dealing' | 'author') => {
    busy = what;
    try {
      onchange(what === 'dealing' ? await api.dealing(!dealing.on) : await api.volunteer());
      error = null;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      busy = null;
    }
  };
</script>

<section class="mt-3" aria-label="Team settings">
  <div class="card mt-3 divide-y divide-[color:var(--ds-border)]">
    <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div class="max-w-copy">
        <p class="font-medium">Send drills to everyone's review queue</p>
        <p class="text-sm text-subtlest">{dealing.on ? 'On: each member gets one drill every two weeks, among their normal reviews.' : 'Each member gets one drill every two weeks, among their normal reviews.'}</p>
      </div>
      <button class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors {dealing.on ? 'bg-brand' : 'bg-neutral-hover'}" role="switch" aria-checked={dealing.on} aria-label="Send drills to everyone's review queue" onclick={() => act('dealing')} disabled={busy !== null}>
        <span class="inline-block h-5 w-5 rounded-full bg-surface shadow transition-transform {dealing.on ? 'translate-x-5' : 'translate-x-0.5'}"></span>
      </button>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div class="max-w-copy">
        <p class="font-medium">Drill author</p>
        <p class="text-sm text-subtlest">
          {#if author.is_you}You until {long_date(author.until ?? '')}. Drills open in your name, so you don't get any.{:else if author.active}A teammate until {long_date(author.until ?? '')}. Drills open in their name.{:else}Drills open in a volunteer's name so the author gives nothing away.{/if}
        </p>
      </div>
      {#if author.is_you}
        <button class="btn-default" onclick={() => act('author')} disabled={busy !== null}>Stand down</button>
      {:else if !author.active}
        <button class="btn-default" onclick={() => act('author')} disabled={busy !== null}>Volunteer for 2 weeks</button>
      {/if}
    </div>
  </div>
  {#if error}<p class="mt-2 text-sm text-danger-text" role="alert">{error}</p>{/if}
</section>
