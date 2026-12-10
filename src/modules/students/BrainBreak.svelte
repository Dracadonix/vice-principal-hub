<script>
  import { onDestroy } from 'svelte';
  import { BRAIN_BREAKS } from './content.js';
  let i = $state(Math.floor(Math.random() * BRAIN_BREAKS.length));
  let left = $state(0);
  let id = null;
  const b = $derived(BRAIN_BREAKS[i]);
  function start() { clearInterval(id); left = 60; id = setInterval(() => { left -= 1; if (left <= 0) { clearInterval(id); left = 0; done = true; } }, 1000); done = false; }
  let done = $state(false);
  onDestroy(() => clearInterval(id));
  function next() { clearInterval(id); left = 0; done = false; i = (i + 1) % BRAIN_BREAKS.length; }
</script>

<div class="game">
  <p class="bb-emoji" aria-hidden="true">{b.emoji}</p>
  <h3 class="kid-q center">{b.title}</h3>
  <p class="kid-how">{b.how}</p>
  {#if left > 0}
    <p class="rps-count" role="timer">{left}</p>
  {:else if done}
    <p class="game-status">Great job! 🎉</p>
  {/if}
  <div class="row center wrap">
    <button class="btn primary big" onclick={start}>{left ? 'Restart' : 'Start 60 seconds'}</button>
    <button class="btn big" onclick={next}>Another one</button>
  </div>
</div>
