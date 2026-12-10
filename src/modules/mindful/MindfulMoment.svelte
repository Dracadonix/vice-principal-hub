<script>
  // Gentle in-app nudges: hourly mindful moments, water, lunch and a moment
  // for herself. Only one shows at a time, and never two close together.
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import { dueNudge } from './mindful.js';

  const prefsQ = liveQuery(async () => (await db.meta.get('mindfulPrefs')) || null);
  const STATE = 'apa.nudges';
  const KICKER = { mindful: 'A mindful moment', water: 'A little nudge', lunch: 'A little nudge', me: 'Just for you' };

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STATE) || '{}');
      const old = localStorage.getItem('apa.mindfulLast'); // from before nudges existed
      if (old && !s.shown?.mindful) s.shown = { ...(s.shown || {}), mindful: old };
      return s;
    } catch { return {}; }
  }
  function store(s) { localStorage.setItem(STATE, JSON.stringify(s)); }

  let shown = $state(null); // { type, key, prompt }
  let breathing = $state(false);

  $effect(() => {
    void app.nowMin; // re-check every clock tick
    if (shown || $prefsQ === undefined) return;
    const st = load();
    const n = dueNudge(new Date(), $prefsQ?.value || {}, st);
    if (n) {
      st.shown = { ...(st.shown || {}), [n.type]: n.key };
      st.lastAt = Date.now();
      if (st.snooze?.type === n.type && n.key.includes('snoozed')) delete st.snooze;
      store(st);
      shown = n;
    }
  });

  function close() { shown = null; breathing = false; }
  function later(minutes) {
    const st = load();
    st.snooze = { type: shown.type, at: Date.now() + minutes * 60000 };
    store(st);
    toast(`Okay, I'll remind you in ${minutes} minutes.`);
    close();
  }
</script>

{#if shown}
  <aside class="mindful nudge-{shown.type}" role="dialog" aria-modal="false" aria-labelledby="mindful-h">
    <p class="mindful-kicker">{KICKER[shown.type]}</p>
    <h2 id="mindful-h">{shown.prompt.title}</h2>
    <p>{shown.prompt.text}</p>
    {#if breathing}
      <div class="breath" aria-hidden="true"><span></span></div>
      <p class="small muted breath-label">Breathe in as it grows, out as it shrinks.</p>
    {/if}
    <div class="row wrap">
      {#if shown.type === 'mindful' && !breathing}<button class="btn" onclick={() => (breathing = true)}>Breathe with me</button>{/if}
      {#if shown.type === 'mindful' && shown.prompt.title === 'One good thing'}<button class="btn" onclick={() => { close(); go('wins'); }}>Add it to my wins jar</button>{/if}
      {#if shown.type === 'lunch' || shown.type === 'me'}<button class="btn" onclick={() => later(15)}>In 15 minutes</button>{/if}
      <button class="btn primary" onclick={close}>{shown.type === 'lunch' ? 'Eating now' : shown.type === 'water' ? 'Got it' : 'Done'}</button>
    </div>
  </aside>
{/if}
