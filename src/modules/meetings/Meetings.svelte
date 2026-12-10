<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveIn, removeFrom, newId, createTaskFromMeeting } from '../../data/repo.js';
  import { formatLongDate, formatShortDate, formatTime, addDays } from '../../data/dates.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import CampusPicker from '../../ui/CampusPicker.svelte';

  let { arg } = $props();
  const mQ = liveQuery(() => db.meetings.orderBy('date').toArray());
  const evQ = liveQuery(() => db.commitments.where('date').between(app.today, addDays(app.today, 14), true, true).sortBy('date'));
  const tQ = liveQuery(() => db.tasks.toArray());
  const meetings = $derived(filterByView(app.view || 'both', $mQ || []));
  const upcoming = $derived(meetings.filter((m) => m.date >= app.today));
  const past = $derived(meetings.filter((m) => m.date < app.today).reverse().slice(0, 15));
  const prepped = $derived(new Set(($mQ || []).map((m) => m.commitmentId).filter(Boolean)));
  const unprepped = $derived(filterByView(app.view || 'both', ($evQ || []).filter((e) => !prepped.has(e.id))));
  const taskById = $derived(Object.fromEntries(($tQ || []).map((t) => [t.id, t])));

  let editing = $state(null);
  let error = $state('');
  let newItem = $state('');
  let newAction = $state('');
  $effect(() => {
    if (arg && $mQ) { const m = $mQ.find((x) => x.id === arg); if (m) open(m); }
  });
  function open(m) { editing = { ...$state.snapshot(m), agenda: (m.agenda || []).map((a) => ({ ...a })) }; error = ''; }
  function blank(ev) {
    const campus = app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'shared';
    return ev
      ? { title: ev.title, date: ev.date, start: ev.start || '', campus: ev.campus, commitmentId: ev.id, attendees: '', agenda: [], notes: '', linkedTaskIds: [] }
      : { title: '', date: app.today, start: '', campus, attendees: '', agenda: [], notes: '', linkedTaskIds: [] };
  }
  async function save(e) {
    e?.preventDefault();
    try {
      const rec = await saveIn('meetings', $state.snapshot(editing), { date: true, required: ['title'], labels: { title: 'a title' } });
      editing.id = rec.id;
      toast('Meeting saved.'); error = '';
      return rec;
    } catch (err) { error = err.message; return null; }
  }
  function addItem() { if (!newItem.trim()) return; editing.agenda.push({ id: newId(), text: newItem.trim(), done: false }); newItem = ''; }
  async function addAction() {
    const typed = newAction;
    if (!typed.trim()) return;
    newAction = ''; // clear first so a quick second entry isn't wiped
    const rec = await save(); if (!rec) { newAction = typed; return; }
    const t = await createTaskFromMeeting(rec.id, typed);
    editing.linkedTaskIds = [...(editing.linkedTaskIds || []), t.id];
    toast('Added to Circle Back.');
  }
  async function remove() {
    if (!confirm('Delete this meeting? Tasks made from it stay in Circle Back.')) return;
    await removeFrom('meetings', editing.id); editing = null;
    if (arg) go('meetings');
  }
</script>

<div class="page-head">
  <div>
    <h1>Meeting prep</h1>
    <p class="muted">Agenda, notes and action items. Action items become Circle Back tasks.</p>
  </div>
  <button class="btn primary" onclick={() => (editing = blank())}>+ New meeting</button>
</div>

{#if editing}
  <form class="card form" onsubmit={save} aria-label="Meeting">
    <div class="form-row">
      <label>Meeting<input bind:value={editing.title} /></label>
      <label>Date<input type="date" bind:value={editing.date} /></label>
      <label>Time<input type="time" bind:value={editing.start} /></label>
      <label>Campus<CampusPicker bind:value={editing.campus} id="mtg-campus" /></label>
    </div>
    <label>Who's coming<input bind:value={editing.attendees} placeholder="e.g. Grade 3 team, Ms. Rivera" /></label>
    <fieldset class="steps-edit">
      <legend>Agenda</legend>
      {#each editing.agenda as it (it.id)}
        <div class="step-edit">
          <input type="checkbox" aria-label="Covered: {it.text}" bind:checked={it.done} />
          <input aria-label="Agenda item" bind:value={it.text} class:done-text={it.done} />
          <button type="button" class="link" aria-label="Remove item" onclick={() => (editing.agenda = editing.agenda.filter((x) => x.id !== it.id))}>✕</button>
        </div>
      {/each}
      <div class="step-edit">
        <input aria-label="New agenda item" bind:value={newItem} placeholder="Add an agenda item" onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addItem(); } }} />
        <button type="button" class="btn" onclick={addItem}>Add</button>
      </div>
    </fieldset>
    <label>Notes<textarea rows="4" bind:value={editing.notes} placeholder="Keep it general. No private student or family details."></textarea></label>
    <fieldset class="steps-edit">
      <legend>Action items</legend>
      <ul class="plain">
        {#each editing.linkedTaskIds || [] as id}
          {#if taskById[id]}<li><button type="button" class="link" onclick={() => go('tasks', id)}>{taskById[id].title}{taskById[id].status === 'done' ? ' (done)' : ''}</button></li>{/if}
        {/each}
      </ul>
      <div class="step-edit">
        <input aria-label="New action item" bind:value={newAction} placeholder="e.g. Send the testing schedule to teachers" onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addAction(); } }} />
        <button type="button" class="btn" onclick={addAction}>Add to Circle Back</button>
      </div>
    </fieldset>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row wrap">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={() => { editing = null; if (arg) go('meetings'); }}>Close</button>
      {#if editing.id}<button class="btn danger push" type="button" onclick={remove}>Delete</button>{/if}
    </div>
  </form>
{/if}

{#if unprepped.length}
  <section class="card">
    <h2>On your calendar (next two weeks)</h2>
    <ul class="plain">
      {#each unprepped as ev (ev.id)}
        <li class="event-assign"><span><strong>{ev.title}</strong> <span class="small muted">{formatShortDate(ev.date)}{ev.start ? ` · ${formatTime(ev.start)}` : ''}</span></span><CampusBadge campus={ev.campus} /><button class="link small" onclick={() => (editing = blank(ev))}>Prep</button></li>
      {/each}
    </ul>
  </section>
{/if}

<h2 class="section-h">Upcoming</h2>
{#if !upcoming.length}<p class="muted">Nothing prepped yet.</p>{/if}
<ul class="task-list">
  {#each upcoming as m (m.id)}
    <li class="card task">
      <span class="time">{m.date === app.today ? 'Today' : formatShortDate(m.date)}</span>
      <button class="task-main" onclick={() => open(m)}>
        <span class="task-title">{m.title}</span>
        <span class="small muted">{(m.agenda || []).length} agenda item{(m.agenda || []).length === 1 ? '' : 's'}{(m.linkedTaskIds || []).length ? ` · ${m.linkedTaskIds.length} action item${m.linkedTaskIds.length > 1 ? 's' : ''}` : ''}</span>
      </button>
      <CampusBadge campus={m.campus} />
    </li>
  {/each}
</ul>
{#if past.length}
  <details class="card"><summary>Past meetings</summary>
    <ul class="plain small">{#each past as m}<li><button class="link" onclick={() => open(m)}>{formatLongDate(m.date)} · {m.title}</button></li>{/each}</ul>
  </details>
{/if}
