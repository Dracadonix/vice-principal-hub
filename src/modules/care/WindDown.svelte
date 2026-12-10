<script>
  // Shown on Today in the 45 minutes before her bedtime. Quiet, and only a suggestion.
  import { go } from '../../app/state.svelte.js';
  let { minutes, closed } = $props();
</script>

<section class="card wind-down" aria-labelledby="wind-h">
  <div class="breath" aria-hidden="true"><span></span></div>
  <div>
    <h2 id="wind-h">Time to wind down</h2>
    <p class="muted">Bedtime in {minutes} min. Screens down soon. Breathe in as the circle grows, out as it shrinks.</p>
    {#if !closed}<button class="link" onclick={() => go('reset')}>Close the day</button>{/if}
  </div>
</section>
