<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { app } from '../../app/state.svelte.js';
  import { mindfulDue, promptFor, DEFAULT_MINDFUL_PREFS } from './mindful.js';

  const prefsQ = liveQuery(() => db.meta.get('mindfulPrefs'));
  const prefs = $derived({ ...DEFAULT_MINDFUL_PREFS, ...($prefsQ?.value || {}) });
  const LAST = 'apa.mindfulLast';

  let shown = $state(null); // { key, prompt }
  let breathing = $state(false);

  $effect(() => {
    void app.nowMin; // re-check every clock tick
    if (shown) return;
    const key = mindfulDue(new Date(), prefs, localStorage.getItem(LAST));
    if (key) {
      localStorage.setItem(LAST, key);
      shown = { key, prompt: promptFor(key) };
    }
  });

  function close() { shown = null; breathing = false; }
</script>

{#if shown}
  <aside class="mindful" role="dialog" aria-modal="false" aria-labelledby="mindful-h">
    <p class="mindful-kicker">A mindful moment</p>
    <h2 id="mindful-h">{shown.prompt.title}</h2>
    <p>{shown.prompt.text}</p>
    {#if breathing}
      <div class="breath" aria-hidden="true"><span></span></div>
      <p class="small muted breath-label">Breathe in as it grows, out as it shrinks.</p>
    {/if}
    <div class="row">
      {#if !breathing}<button class="btn" onclick={() => (breathing = true)}>Breathe with me</button>{/if}
      <button class="btn primary" onclick={close}>Done</button>
    </div>
  </aside>
{/if}
