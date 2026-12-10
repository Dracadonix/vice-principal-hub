<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveWalkthrough, deleteWalkthrough, createTaskFromWalkthrough, WALKTHROUGH_AREAS, RATINGS } from '../../data/repo.js';
  import { formatLongDate, formatTime, toISODate } from '../../data/dates.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';

  let { arg } = $props();
  const q = liveQuery(() => db.walkthroughs.orderBy('date').reverse().toArray());
  const tasksQ = liveQuery(() => db.tasks.toArray());
  const list = $derived(filterByView(app.view || 'both', $q || []));
  const taskById = $derived(Object.fromEntries(($tasksQ || []).map((t) => [t.id, t])));

  function nowTime() { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
  function blank() {
    const campus = app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'idyllwild';
    return { campus, date: app.today, time: nowTime(), room: '', classLabel: '', ratings: {}, notes: {}, positives: '', followUps: '', linkedTaskIds: [] };
  }

  let editing = $state(null);
  let error = $state('');

  $effect(() => {
    if (arg === 'new') { editing = blank(); error = ''; }
    else if (arg && $q) {
      const w = $q.find((x) => x.id === arg);
      if (w) { editing = { ...blank(), ...w, ratings: { ...(w.ratings || {}) }, notes: { ...(w.notes || {}) } }; error = ''; }
    }
  });

  async function save(e) {
    e?.preventDefault();
    try {
      const rec = await saveWalkthrough($state.snapshot(editing));
      editing.id = rec.id;
      toast('Walkthrough saved.');
      return rec;
    } catch (err) { error = err.message; return null; }
  }

  async function makeTask() {
    const rec = await save();
    if (!rec) return;
    const task = await createTaskFromWalkthrough(rec.id);
    editing.linkedTaskIds = [...(editing.linkedTaskIds || []), task.id];
    toast('Follow-up task added to Circle Back, linked to this walkthrough.');
  }

  function close() { editing = null; error = ''; if (arg) go('walkthroughs'); }

  async function remove() {
    if (!confirm('Delete this walkthrough? Any tasks made from it stay in Circle Back.')) return;
    await deleteWalkthrough(editing.id);
    toast('Walkthrough deleted.');
    close();
  }

  const summary = (w) => WALKTHROUGH_AREAS.filter(([k]) => w.ratings?.[k]).map(([k, l]) => `${l}: ${RATINGS[w.ratings[k]]}`).join(' · ');
</script>

<div class="page-head">
  <div>
    <h1>Walkthroughs</h1>
    <p class="muted">Quick classroom visit notes. Turn follow-ups into Circle Back tasks with one tap.</p>
  </div>
  <button class="btn primary" onclick={() => { editing = blank(); error = ''; }}>+ New walkthrough</button>
</div>

{#if editing}
  <form class="card form" onsubmit={save} aria-label="Walkthrough">
    <h2>{editing.id ? 'Walkthrough' : 'New walkthrough'}</h2>
    <div class="form-row">
      <label>Campus
        <select bind:value={editing.campus} id="wt-campus"><option value="cottonwood">Cottonwood</option><option value="idyllwild">Idyllwild</option></select>
      </label>
      <label>Date<input type="date" bind:value={editing.date} required /></label>
      <label>Time<input type="time" bind:value={editing.time} /></label>
      <label>Room (optional)<input bind:value={editing.room} /></label>
    </div>
    <label>Class or grade (optional)<input bind:value={editing.classLabel} placeholder="e.g. 2nd grade, 7th grade science" /></label>

    <div class="areas">
      {#each WALKTHROUGH_AREAS as [key, label]}
        <fieldset class="area">
          <legend>{label}</legend>
          <div class="rating" role="radiogroup" aria-label={label}>
            {#each RATINGS.slice(1) as r, i}
              <button type="button" role="radio" aria-checked={editing.ratings[key] === i + 1} class="chip" class:active={editing.ratings[key] === i + 1} onclick={() => (editing.ratings[key] = editing.ratings[key] === i + 1 ? 0 : i + 1)}>{r}</button>
            {/each}
          </div>
          <textarea rows="2" aria-label="{label} notes" placeholder="What did you notice?" bind:value={editing.notes[key]}></textarea>
        </fieldset>
      {/each}
    </div>

    <label>Positive observations<textarea rows="2" bind:value={editing.positives} placeholder="What went well? Worth sharing with the teacher."></textarea></label>
    <label>Follow-up opportunities<textarea rows="2" bind:value={editing.followUps} placeholder="Anything to circle back on?"></textarea></label>

    {#if (editing.linkedTaskIds || []).length}
      <div class="linked">
        <p class="small"><strong>Linked tasks</strong></p>
        <ul class="plain">
          {#each editing.linkedTaskIds as id}
            {#if taskById[id]}<li><button type="button" class="link" onclick={() => go('tasks', id)}>{taskById[id].title}{taskById[id].status === 'done' ? ' (done)' : ''}</button></li>{/if}
          {/each}
        </ul>
      </div>
    {/if}

    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row wrap">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={makeTask}>Create follow-up task</button>
      <button class="btn" type="button" onclick={close}>Close</button>
      {#if editing.id}<button class="btn danger push" type="button" onclick={remove}>Delete</button>{/if}
    </div>
  </form>
{/if}

{#if list.length === 0}
  <p class="card muted">No walkthroughs yet. Tap "New walkthrough" when you step into a classroom.</p>
{:else}
  <ul class="task-list">
    {#each list as w (w.id)}
      <li class="card task">
        <span class="time">{w.time ? formatTime(w.time) : ''}</span>
        <button class="task-main" onclick={() => go('walkthroughs', w.id)}>
          <span class="task-title">{formatLongDate(w.date)}{w.room ? ` · Room ${w.room}` : ''}{w.classLabel ? ` · ${w.classLabel}` : ''}</span>
          <span class="small muted">{summary(w) || 'No ratings'}{(w.linkedTaskIds || []).length ? ` · ${w.linkedTaskIds.length} linked task${w.linkedTaskIds.length > 1 ? 's' : ''}` : ''}</span>
        </button>
        <CampusBadge campus={w.campus} />
      </li>
    {/each}
  </ul>
{/if}
