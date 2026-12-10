<script>
  import { onMount } from 'svelte';
  import { loadFocus, saveFocus, secondsLeft, clock, chime } from './focus.js';

  const LENGTHS = [10, 15, 25, 45];
  let focus = $state(loadFocus());
  let minutes = $state(focus?.minutes || 25);
  let label = $state(focus?.label || '');
  let now = $state(Date.now());
  let done = $state(false);

  const left = $derived(focus ? secondsLeft(focus, now) : minutes * 60);
  const running = $derived(!!focus && focus.pausedLeft == null && left > 0);

  onMount(() => {
    const t = setInterval(() => {
      now = Date.now();
      if (focus && focus.pausedLeft == null && secondsLeft(focus, now) === 0) {
        focus = null; saveFocus(null); done = true; chime();
      }
    }, 500);
    return () => clearInterval(t);
  });

  function start() {
    done = false;
    const secs = focus?.pausedLeft ?? minutes * 60;
    focus = { minutes, label, endAt: Date.now() + secs * 1000 };
    saveFocus(focus); now = Date.now();
  }
  function pause() { focus = { ...focus, pausedLeft: secondsLeft(focus) }; saveFocus(focus); }
  function reset() { focus = null; saveFocus(null); done = false; }
</script>

<h1>Focus timer</h1>
<p class="muted">One thing, door closed, for a set time. A soft chime plays at the end if the app is open.</p>

<section class="card focus">
  {#if !focus}
    <div class="row wrap center" role="radiogroup" aria-label="Minutes">
      {#each LENGTHS as m}<button class="chip" role="radio" aria-checked={minutes === m} class:active={minutes === m} onclick={() => (minutes = m)}>{m} min</button>{/each}
    </div>
    <label>Working on (optional)<input bind:value={label} placeholder="e.g. Observation write-ups" /></label>
  {:else if focus.label}
    <p class="focus-label">{focus.label}</p>
  {/if}
  <p class="focus-clock" role="timer" aria-live="off">{clock(left)}</p>
  {#if done}<p class="focus-done" role="status">Time's up. Nice focus. Stretch, sip some water.</p>{/if}
  <div class="row center">
    {#if running}<button class="btn" onclick={pause}>Pause</button>
    {:else}<button class="btn primary big" onclick={start}>{focus ? 'Resume' : 'Start'}</button>{/if}
    {#if focus}<button class="btn" onclick={reset}>Reset</button>{/if}
  </div>
</section>
