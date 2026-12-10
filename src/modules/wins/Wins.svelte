<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveIn, removeFrom } from '../../data/repo.js';
  import { formatLongDate } from '../../data/dates.js';
  import { app, toast } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import WinsJar from './WinsJar.svelte';
  import { randomWin } from './wins.js';

  const q = liveQuery(() => db.wins.orderBy('date').reverse().toArray());
  const all = $derived($q || []);
  const list = $derived(filterByView(app.view || 'both', all));
  let text = $state('');
  let pulled = $state(null);
  let error = $state('');

  async function add(e) {
    e.preventDefault();
    const typed = text;
    try {
      const campus = app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'shared';
      if (!typed.trim()) throw new Error('Please fill in your win.');
      text = ''; error = ''; // clear first so a quick second entry isn't wiped
      await saveIn('wins', { text: typed.trim(), date: app.today, campus }, { date: true, required: ['text'], labels: { text: 'your win' } });
      toast('Into the jar it goes.');
    } catch (err) { error = err.message; if (!text) text = typed; }
  }
  async function remove(w) {
    if (!confirm('Take this win out of the jar?')) return;
    await removeFrom('wins', w.id);
    if (pulled?.id === w.id) pulled = null;
  }
</script>

<div class="page-head">
  <div>
    <h1>Wins Jar</h1>
    <p class="muted">Small good moments, saved for the days you need them.</p>
  </div>
</div>

<section class="card wins-hero">
  <WinsJar count={all.length} size={130} />
  <div class="wins-hero-text">
    <p class="wins-count">{all.length} win{all.length === 1 ? '' : 's'} in the jar</p>
    <form class="wins-add" onsubmit={add}>
      <label class="sr-only" for="win-text">A win from today</label>
      <input id="win-text" bind:value={text} placeholder="A kid read a whole page out loud. A teacher said thanks…" />
      <button class="btn primary" type="submit">Add a win</button>
    </form>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    {#if all.length}<button class="link" onclick={() => (pulled = randomWin(all, pulled?.id))}>Pull one out of the jar</button>{/if}
  </div>
</section>

{#if pulled}
  <section class="card win-slip" aria-live="polite">
    <p class="small muted">From {formatLongDate(pulled.date)}</p>
    <p class="win-text">{pulled.text}</p>
    <button class="link small" onclick={() => (pulled = null)}>Put it back</button>
  </section>
{/if}

{#if list.length}
  <ul class="plain wins-list">
    {#each list as w (w.id)}
      <li class="card">
        <div><p class="win-line">{w.text}</p><p class="small muted">{formatLongDate(w.date)}</p></div>
        <CampusBadge campus={w.campus} />
        <button class="link small" aria-label="Remove win" onclick={() => remove(w)}>✕</button>
      </li>
    {/each}
  </ul>
{:else}
  <p class="card muted">The jar is empty. The first win can be tiny. Tiny counts.</p>
{/if}
