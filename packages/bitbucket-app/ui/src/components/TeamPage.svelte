<script lang="ts">
  // The workspace page is a full drill room too, so a workspace with no repositories still has a way in.
  import Room from './Room.svelte';
</script>

<Room workspace={true} />
