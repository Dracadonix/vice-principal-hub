<script>
  // Gentle in-app nudges: hourly mindful moments, water, lunch and a moment
  // for herself. Only one shows at a time, and never two close together.
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import { dueNudge } from './mindful.js';
  import { live } from '../../app/live.svelte.js';
  import { coverageCounts } from '../staff/staffLogic.js';
  import { addDays } from '../../data/dates.js';

  // For the staff check-in: someone who has covered a lot in the last two weeks.
  // Worked out on the spot from coverage records; nothing about anyone is stored.
  const busiest = $derived.by(() => {
    const counts = coverageCounts(live.absences || [], addDays(app.today, -14));
    const [id, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || [];
    const person = (live.staff || []).find((s) => s.id === id);
    return person && n >= 2 ? { name: person.name, n } : null;
  });

  const prefsQ = liveQuery(async () => (await db.meta.get('mindfulPrefs')) || null);
  const STATE = 'apa.nudges';
  const KICKER = { mindful: 'A mindful moment', water: 'A little nudge', lunch: 'A little nudge', me: 'Just for you', staff: 'Your staff' };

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
    {#if shown.type === 'staff' && busiest}<p class="small nudge-hint">{busiest.name} has covered {busiest.n} times in the last two weeks. Maybe start there.</p>{/if}
    {#if breathing}
      <div class="breath" aria-hidden="true"><span></span></div>
      <p class="small muted breath-label">Breathe in as it grows, out as it shrinks.</p>
    {/if}
    <div class="row wrap">
      {#if shown.type === 'mindful' && !breathing}<button class="btn" onclick={() => (breathing = true)}>Breathe with me</button>{/if}
      {#if shown.type === 'mindful' && shown.prompt.title === 'One good thing'}<button class="btn" onclick={() => { close(); go('wins'); }}>Add it to my wins jar</button>{/if}
      {#if shown.type === 'lunch' || shown.type === 'me' || shown.type === 'staff'}<button class="btn" onclick={() => later(15)}>In 15 minutes</button>{/if}
      <button class="btn primary" onclick={close}>{shown.type === 'lunch' ? 'Eating now' : shown.type === 'water' ? 'Got it' : 'Done'}</button>
    </div>
  </aside>
{/if}
