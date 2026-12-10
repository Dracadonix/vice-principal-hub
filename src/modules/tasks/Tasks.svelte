<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveTask, deleteTask, completeTask } from '../../data/repo.js';
  import { REPEATS, repeatLabel } from './repeat.js';
  import { formatShortDate } from '../../data/dates.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import CampusPicker from '../../ui/CampusPicker.svelte';

  let { arg } = $props();

  const CATEGORIES = ['Students', 'Staff', 'Parents', 'Facilities', 'Meetings', 'Paperwork', 'Other'];
  const tasksQ = liveQuery(() => db.tasks.toArray());
  const visible = $derived(filterByView(app.view || 'both', $tasksQ || []));

  const groups = $derived.by(() => {
    const open = visible.filter((t) => t.status !== 'done');
    const sortDue = (a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
    const urgent = open.filter((t) => t.status === 'open' && (t.priority === 'high' || (t.dueDate && t.dueDate <= app.today))).sort(sortDue);
    const waiting = open.filter((t) => t.status === 'waiting').sort((a, b) => (a.followUpDate || '9999').localeCompare(b.followUpDate || '9999'));
    const later = open.filter((t) => t.status === 'open' && !urgent.includes(t)).sort(sortDue);
    const done = visible.filter((t) => t.status === 'done').sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || '')).slice(0, 15);
    return { urgent, waiting, later, done };
  });

  function blank() {
    return { title: '', description: '', campus: app.view === 'both' || !app.view ? 'shared' : app.view, category: 'Other', priority: 'normal', status: 'open', dueDate: '', followUpDate: '', waitingOn: '', notes: '', repeat: '' };
  }

  let editing = $state(null);
  let error = $state('');
  let showDone = $state(false);

  $effect(() => {
    if (arg === 'new') { editing = blank(); error = ''; }
    else if (arg && $tasksQ) {
      const t = $tasksQ.find((x) => x.id === arg);
      if (t) { editing = { ...blank(), ...t }; error = ''; }
    }
  });

  async function submit(e) {
    e.preventDefault();
    try {
      await saveTask($state.snapshot(editing));
      toast(editing.id ? 'Task updated.' : 'Task added.');
      close();
    } catch (err) { error = err.message; }
  }

  function close() { editing = null; error = ''; if (arg) go('tasks'); }

  async function setStatus(t, status) {
    if (status === 'done') {
      const r = await completeTask($state.snapshot(t), app.today);
      toast(r.repeated ? `Done. Next one: ${formatShortDate(r.task.dueDate)}.` : 'Marked done.');
      return;
    }
    await saveTask({ ...t, status });
    toast('Reopened.');
  }

  async function remove() {
    if (!confirm(`Delete "${editing.title}"? This cannot be undone.`)) return;
    await deleteTask(editing.id);
    toast('Task deleted.');
    close();
  }
</script>

<div class="page-head">
  <div>
    <h1>Circle Back</h1>
    <p class="muted">Unfinished tasks stay here until you close them.</p>
  </div>
  <button class="btn primary" onclick={() => { editing = blank(); error = ''; }}>+ New task</button>
</div>

{#if editing}
  <form class="card form" onsubmit={submit} aria-label={editing.id ? 'Edit task' : 'New task'}>
    <h2>{editing.id ? 'Edit task' : 'New task'}</h2>
    <label>Title<input bind:value={editing.title} required /></label>
    <div class="form-row">
      <label>Campus<CampusPicker bind:value={editing.campus} id="task-campus" /></label>
      <label>Category
        <select bind:value={editing.category}>{#each CATEGORIES as c}<option>{c}</option>{/each}</select>
      </label>
      <label>Priority
        <select bind:value={editing.priority}><option value="normal">Normal</option><option value="high">High</option></select>
      </label>
    </div>
    <div class="form-row">
      <label>Status
        <select bind:value={editing.status}>
          <option value="open">To do</option>
          <option value="waiting">Waiting on someone</option>
          <option value="done">Done</option>
        </select>
      </label>
      <label>Due date<input type="date" bind:value={editing.dueDate} /></label>
      <label>Follow-up date<input type="date" bind:value={editing.followUpDate} /></label>
    </div>
    <label>Repeats
      <select bind:value={editing.repeat}>{#each Object.entries(REPEATS) as [k, l]}<option value={k}>{l}</option>{/each}</select>
    </label>
    {#if editing.repeat}<p class="small muted">When you tick it off, it moves to its next date instead of finishing.{editing.dueDate ? '' : ' It starts from today.'}</p>{/if}
    {#if editing.status === 'waiting'}
      <label>Waiting on<input bind:value={editing.waitingOn} placeholder="Who or what?" /></label>
    {/if}
    {#if editing.meetingId}<p class="small task-link">From a meeting · <button type="button" class="link" onclick={() => go('meetings', editing.meetingId)}>Open meeting</button></p>{/if}
    {#if editing.walkthroughId}<p class="small task-link">From a walkthrough · <button type="button" class="link" onclick={() => go('walkthroughs', editing.walkthroughId)}>Open walkthrough</button></p>{/if}
    <label>Description<textarea rows="2" bind:value={editing.description}></textarea></label>
    <label>Notes<textarea rows="2" bind:value={editing.notes}></textarea></label>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={close}>Cancel</button>
      {#if editing.id}<button class="btn danger push" type="button" onclick={remove}>Delete</button>{/if}
    </div>
  </form>
{/if}

{#snippet taskList(title, items, empty)}
  <section class="task-group">
    <h2>{title} <span class="count">{items.length}</span></h2>
    {#if items.length === 0}
      <p class="small muted">{empty}</p>
    {:else}
      <ul class="task-list">
        {#each items as t (t.id)}
          <li class="card task" class:overdue={t.dueDate && t.dueDate < app.today && t.status !== 'done'}>
            <input type="checkbox" checked={t.status === 'done'} aria-label="Mark {t.title} done" onchange={() => setStatus(t, t.status === 'done' ? 'open' : 'done')} />
            <button class="task-main" onclick={() => go('tasks', t.id)}>
              <span class="task-title">{t.title}</span>
              <span class="small muted">
                {t.category}
                {#if t.dueDate} · due {formatShortDate(t.dueDate)}{/if}
                {#if t.status === 'waiting' && t.waitingOn} · waiting on {t.waitingOn}{/if}
                {#if t.followUpDate} · follow up {formatShortDate(t.followUpDate)}{/if}
                {#if t.priority === 'high'} · <strong>high priority</strong>{/if}
                {#if t.repeat} · <span class="repeat-tag">↻ {repeatLabel(t.repeat).toLowerCase()}</span>{/if}
              </span>
            </button>
            <CampusBadge campus={t.campus} />
          </li>
        {/each}
      </ul>
    {/if}
  </section>
{/snippet}

{@render taskList('Today / Urgent', groups.urgent, 'Nothing urgent right now.')}
{@render taskList('Waiting on someone', groups.waiting, 'Not waiting on anyone.')}
{@render taskList('Later', groups.later, 'Nothing saved for later.')}

<button class="link" onclick={() => (showDone = !showDone)}>{showDone ? 'Hide' : 'Show'} recently completed ({groups.done.length})</button>
{#if showDone}{@render taskList('Recently completed', groups.done, 'Nothing completed yet.')}{/if}
