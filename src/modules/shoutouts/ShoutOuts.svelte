<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveIn, removeFrom } from '../../data/repo.js';
  import { formatLongDate, addDays } from '../../data/dates.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import CampusPicker from '../../ui/CampusPicker.svelte';

  let { arg } = $props();
  const q = liveQuery(() => db.shoutOuts.orderBy('date').reverse().toArray());
  const list = $derived(filterByView(app.view || 'both', $q || []));
  const weekCount = $derived(list.filter((s) => s.date > addDays(app.today, -7)).length);

  const TYPES = [['staff', 'Staff member'], ['student', 'Student'], ['class', 'Class'], ['team', 'Team or group']];
  const IDEAS = [
    'Thank you for staying calm and kind during a hard moment today.',
    'Your classroom routines made my walkthrough a joy. The kids knew exactly what to do.',
    'I noticed how you included a new student at recess. That was really kind.',
    'Thank you for covering without being asked. It made a big difference.',
    'You worked so hard on that reading goal, and it shows!',
    'Your hallway greetings set a warm tone for the whole morning.',
  ];

  function blank() {
    return { to: '', toType: 'staff', message: '', from: '', date: app.today, campus: app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'shared', delivered: false };
  }
  let editing = $state(null);
  let card = $state(null);
  let error = $state('');

  $effect(() => {
    if (arg === 'new') { editing = blank(); error = ''; }
    else if (arg && $q) { const s = $q.find((x) => x.id === arg); if (s) editing = { ...s }; }
  });

  async function save(e) {
    e?.preventDefault();
    try {
      const rec = await saveIn('shoutOuts', $state.snapshot(editing), { date: true, required: ['to', 'message'], labels: { to: 'who it is for', message: 'the message' } });
      toast('Shout-out saved.');
      editing = null; error = '';
      if (arg) go('shout-outs');
      return rec;
    } catch (err) { error = err.message; }
  }
  async function toggleDelivered(s) { await saveIn('shoutOuts', { ...s, delivered: !s.delivered }); }
  async function remove(s) {
    if (!confirm('Delete this shout-out?')) return;
    await removeFrom('shoutOuts', s.id);
    editing = null; toast('Deleted.');
  }
</script>

<div class="page-head">
  <div>
    <h1>Shout-outs</h1>
    <p class="muted">Notice the good stuff. {weekCount ? `${weekCount} this week.` : ''} The app never sends anything. You share them your way.</p>
  </div>
  <button class="btn primary" onclick={() => { editing = blank(); error = ''; }}>+ New shout-out</button>
</div>

{#if editing}
  <form class="card form" onsubmit={save} aria-label="Shout-out">
    <div class="form-row">
      <label>For<input bind:value={editing.to} placeholder="Name" /></label>
      <label>Who is it<select bind:value={editing.toType}>{#each TYPES as [v, l]}<option value={v}>{l}</option>{/each}</select></label>
      <label>Date<input type="date" bind:value={editing.date} /></label>
    </div>
    {#if editing.toType === 'student'}<p class="small muted">For students, a first name is plenty.</p>{/if}
    <label>Campus<CampusPicker bind:value={editing.campus} id="so-campus" /></label>
    <label>Message<textarea rows="3" bind:value={editing.message} placeholder="What did you notice?"></textarea></label>
    <div class="ideas">
      <span class="small muted">Need a start?</span>
      {#each IDEAS as idea}<button type="button" class="chip" onclick={() => (editing.message = idea)}>{idea.slice(0, 38)}…</button>{/each}
    </div>
    <label>Signed (optional)<input bind:value={editing.from} placeholder="e.g. Mrs. ___" /></label>
    <label class="check"><input type="checkbox" bind:checked={editing.delivered} /> Already shared it</label>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row wrap">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={() => (card = $state.snapshot(editing))} disabled={!editing.to || !editing.message}>Make a card</button>
      <button class="btn" type="button" onclick={() => { editing = null; if (arg) go('shout-outs'); }}>Cancel</button>
      {#if editing.id}<button class="btn danger push" type="button" onclick={() => remove(editing)}>Delete</button>{/if}
    </div>
  </form>
{/if}

{#if card}
  <div class="card-overlay" role="dialog" aria-modal="true" aria-label="Shout-out card">
    <div class="shout-card print-area">
      <p class="shout-kicker">A shout-out for</p>
      <p class="shout-to">{card.to}</p>
      <p class="shout-msg">{card.message}</p>
      {#if card.from}<p class="shout-from">— {card.from}</p>{/if}
      <p class="shout-date">{formatLongDate(card.date)}</p>
    </div>
    <div class="row center no-print">
      <button class="btn primary" onclick={() => window.print()}>Print</button>
      <button class="btn" onclick={() => (card = null)}>Close</button>
    </div>
  </div>
{/if}

{#if list.length === 0}
  <p class="card muted">No shout-outs yet. Who made today better?</p>
{:else}
  <ul class="task-list">
    {#each list as s (s.id)}
      <li class="card task">
        <input type="checkbox" checked={s.delivered} aria-label="Shared with {s.to}" onchange={() => toggleDelivered(s)} />
        <button class="task-main" onclick={() => go('shout-outs', s.id)}>
          <span class="task-title">{s.to} <span class="small muted">· {TYPES.find((t) => t[0] === s.toType)?.[1]}</span></span>
          <span class="small muted">{formatLongDate(s.date)} · {s.message}</span>
        </button>
        <button class="link small" onclick={() => (card = { ...s })}>Card</button>
        <CampusBadge campus={s.campus} />
      </li>
    {/each}
  </ul>
{/if}
