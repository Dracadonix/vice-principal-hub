<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveTask, saveDayReset, closeDay, reopenDay, saveIn, completeTask } from '../../data/repo.js';
  import { formatLongDate, formatShortDate } from '../../data/dates.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import { live, startLive } from '../../app/live.svelte.js';
  import { dayTimes, workDate } from '../care/daytimes.js';
  import { promptFor } from '../care/journal.js';
  startLive();
  // After midnight (before her morning), closing the day still closes last night's day.
  const day = $derived(workDate(app.today, app.nowMin, dayTimes(live.meta)));
  let promptShift = $state(0);
  const prompt = $derived(promptFor(day, promptShift));
  import Icon from '../../ui/Icon.svelte';

  const tasksQ = liveQuery(() => db.tasks.toArray());
  const resetQ = liveQuery(() => db.dayResets.get(day));
  const open = $derived(filterByView('both', ($tasksQ || []).filter((t) => t.status !== 'done'))
    .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999')));
  const doneToday = $derived(($tasksQ || []).filter((t) => t.status === 'done' && (t.completedAt || '').slice(0, 10) === app.today));

  let thoughts = $state('');
  let priorities = $state([]);
  let loaded = false;
  $effect(() => {
    const r = $resetQ;
    if (!loaded && $resetQ !== undefined) { loaded = true; thoughts = r?.thoughts || ''; priorities = [...(r?.priorityTaskIds || [])]; }
  });
  const closed = $derived(!!$resetQ?.closedAt);

  function togglePriority(id) {
    if (priorities.includes(id)) priorities = priorities.filter((x) => x !== id);
    else if (priorities.length < 3) priorities = [...priorities, id];
    else toast('Three is plenty. Unpick one first.');
  }
  async function saveDraft() { await saveDayReset(day, { thoughts, priorityTaskIds: [...priorities] }); toast('Saved. You can come back to this.'); }
  let win = $state('');
  async function saveWin() {
    if (!win.trim()) return;
    const campus = app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'shared';
    const typed = win.trim();
    win = ''; // clear first so a quick second entry isn't wiped
    try { await saveIn('wins', { text: typed, date: day, campus }, { date: true }); }
    catch (e) { win = typed; throw e; }
    toast('Added to your wins jar.');
  }
  async function close() {
    await saveWin();
    await closeDay(day, { thoughts, priorityTaskIds: [...priorities] });
    toast('Day closed. Rest well.');
    go('dashboard');
  }
  async function markDone(t) {
    const r = await completeTask($state.snapshot(t), app.today);
    toast(r.repeated ? `Done. "${t.title}" is next due ${formatShortDate(r.task.dueDate)}.` : `Marked "${t.title}" done.`);
  }
  const label = (t) => (t.dueDate && t.dueDate < app.today ? 'overdue' : t.dueDate === app.today ? 'due today' : t.status === 'waiting' ? `waiting${t.waitingOn ? ` on ${t.waitingOn}` : ''}` : '');
</script>

<div class="page-head">
  <div>
    <h1>End-of-Day Reset</h1>
    <p class="muted">{formatLongDate(day)}. A few minutes to set things down before you go home.</p>
  </div>
</div>

{#if closed}
  <section class="card reset-done">
    <h2 class="with-icon"><Icon name="moon" /> Today is closed</h2>
    <p>Your notes and tomorrow's priorities are saved. They will be waiting in the morning briefing.</p>
    <div class="row wrap">
      <button class="btn primary" onclick={() => go('dashboard')}>Back to Today</button>
      <button class="btn" onclick={async () => { await reopenDay(day); toast('Day reopened.'); }}>Reopen the day</button>
    </div>
  </section>
{/if}

<section class="card reset-step">
  <h2><span class="step-n">1</span> Get it out of your head</h2>
  <p class="journal-prompt"><span class="small muted">Today's journal prompt:</span> {prompt} <button class="link small" onclick={() => promptShift++}>Another one</button></p>
  <label class="sr-only" for="reset-thoughts">Thoughts from today</label>
  <textarea id="reset-thoughts" rows="4" bind:value={thoughts} placeholder="Anything still rattling around? Write it here so you don't have to carry it home."></textarea>
</section>

<section class="card reset-step">
  <h2><span class="step-n">♥</span> One win from today</h2>
  <p class="small muted">Something that went right, however small. It goes in your wins jar.</p>
  <div class="wins-add">
    <label class="sr-only" for="reset-win">One win from today</label>
    <input id="reset-win" bind:value={win} placeholder="e.g. Room 6 lined up perfectly after recess" />
    <button class="btn" onclick={saveWin} disabled={!win.trim()}>Add to jar</button>
  </div>
</section>

<section class="card reset-step">
  <h2><span class="step-n">2</span> Look over what's still open</h2>
  {#if doneToday.length}<p class="small muted">You finished {doneToday.length} thing{doneToday.length > 1 ? 's' : ''} today. Nice.</p>{/if}
  {#if open.length === 0}
    <p class="muted">Nothing open. That is a rare and beautiful thing.</p>
  {:else}
    <p class="small muted">Nothing here gets deleted. Unfinished tasks simply carry forward. Tap the star to make one of tomorrow's priorities (up to three).</p>
    <ul class="plain reset-list">
      {#each open as t (t.id)}
        <li class:picked={priorities.includes(t.id)}>
          <button class="star" aria-pressed={priorities.includes(t.id)} aria-label="Priority for tomorrow: {t.title}" onclick={() => togglePriority(t.id)}>{priorities.includes(t.id) ? '★' : '☆'}</button>
          <span class="reset-title">{t.title}{#if label(t)}<span class="small muted"> · {label(t)}</span>{/if}</span>
          <CampusBadge campus={t.campus} />
          <button class="link small" onclick={() => markDone(t)}>Done</button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="card reset-step">
  <h2><span class="step-n">3</span> Tomorrow's priorities</h2>
  {#if priorities.length === 0}
    <p class="muted">None picked yet. That's okay too.</p>
  {:else}
    <ol class="reset-priorities">
      {#each priorities as id}<li>{($tasksQ || []).find((t) => t.id === id)?.title}</li>{/each}
    </ol>
  {/if}
  <div class="row wrap">
    <button class="btn primary" onclick={close}>{closed ? 'Update and close' : 'Close the day'}</button>
    <button class="btn" onclick={saveDraft}>Save for later</button>
  </div>
</section>
