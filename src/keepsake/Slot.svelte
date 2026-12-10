<script>
  // Dashboard spot. Renders nothing (and loads nothing) until revealed.
  import { gate } from './gate.svelte.js';
  const load = () => import('./recipient.js');
</script>

{#if gate.published}
  {#await load() then m}<m.Featured />{/await}
{/if}
