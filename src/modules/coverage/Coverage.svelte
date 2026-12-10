<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveIn, removeFrom, newId } from '../../data/repo.js';
  import { addDays, formatLongDate } from '../../data/dates.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import StaffList from '../staff/StaffList.svelte';
  import { suggestCoverage, coverageCounts, needsCoverage } from '../staff/staffLogic.js';

  let { arg } = $props();
  const staffQ = liveQuery(() => db.staff.toArray());
  const absQ = liveQuery(() => db.absences.orderBy('date').toArray());
  const staff = $derived($staffQ || []);
  const name = (id) => staff.find((s) => s.id === id)?.name || 'Someone removed';
  const since = $derived(addDays(app.today, -30));
  const upcoming = $derived(filterByView(app.view || 'both', ($absQ || []).filter((a) => a.date >= app.today)));
  const past = $derived(filterByView(app.view || 'both', ($absQ || []).filter((a) => a.date < app.today)).reverse().slice(0, 15));
  const counts = $derived(coverageCounts($absQ || [], since));
  const fairness = $derived(staff.map((s) => ({ ...s, covers: counts[s.id] || 0 })).filter((s) => s.covers).sort((a, b) => b.covers - a.covers));

  function blank() {
    return { date: app.today, campus: app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'idyllwild', staffId: '', sub: '', note: '', slots: [{ id: newId(), when: 'All day', coveredBy: '' }] };
  }
  let editing = $state(null);
  let error = $state('');
  $effect(() => {
    if (arg === 'new') editing = blank();
    else if (arg && $absQ) { const a = $absQ.find((x) => x.id === arg); if (a) editing = { ...a, slots: (a.slots || []).map((s) => ({ ...s })) }; }
  });
  const suggestions = $derived(editing ? suggestCoverage(staff.filter((s) => s.id !== editing.staffId), $absQ || [], editing.date, editing.campus, since) : []);

  async function save(e) {
    e?.preventDefault();
    try {
      const rec = $state.snapshot(editing);
      rec.slots = rec.slots.filter((s) => s.when.trim() || s.coveredBy);
      await saveIn('absences', rec, { date: true, required: ['staffId'], labels: { staffId: 'who is out' } });
      toast('Absence saved.'); editing = null; error = '';
      if (arg) go('coverage');
    } catch (err) { error = err.message; }
  }
  async function remove() {
    if (!confirm('Delete this absence?')) return;
    await removeFrom('absences', editing.id); editing = null; toast('Deleted.');
  }
  const status = (a) => (needsCoverage(a) ? 'Needs coverage' : a.sub ? `Sub: ${a.sub}` : 'Covered');
</script>

<div class="page-head">
  <div>
    <h1>Absences and coverage</h1>
    <p class="muted">Track who is out and who is covering. Suggestions favor people who have covered least in the last 30 days. You make every call.</p>
  </div>
  <button class="btn primary" onclick={() => { editing = blank(); error = ''; }} disabled={!staff.length}>+ Log an absence</button>
</div>

<StaffList />
{#if !staff.length}<p class="card muted">Add staff first (tap "Edit staff list" above), then log absences.</p>{/if}

{#if editing}
  <form class="card form" onsubmit={save} aria-label="Absence">
    <div class="form-row">
      <label>Who is out
        <select bind:value={editing.staffId}><option value="">Choose…</option>{#each staff as s}<option value={s.id}>{s.name}</option>{/each}</select>
      </label>
      <label>Date<input type="date" bind:value={editing.date} /></label>
      <label>Campus<select bind:value={editing.campus}><option value="cottonwood">Cottonwood</option><option value="idyllwild">Idyllwild</option></select></label>
    </div>
    <label>Substitute (if there is one)<input bind:value={editing.sub} placeholder="Name of the sub, or leave blank" /></label>
    <fieldset class="steps-edit">
      <legend>Coverage</legend>
      {#each editing.slots as sl (sl.id)}
        <div class="step-edit">
          <input aria-label="When" bind:value={sl.when} placeholder="e.g. Block 1, 10:00–10:45, Recess duty" />
          <select aria-label="Covered by {sl.when}" bind:value={sl.coveredBy}>
            <option value="">Nobody yet</option>
            {#each suggestions as s}<option value={s.id}>{s.name} ({s.covers} recent)</option>{/each}
          </select>
          <button type="button" class="link" aria-label="Remove slot" onclick={() => (editing.slots = editing.slots.filter((x) => x.id !== sl.id))}>✕</button>
        </div>
      {/each}
      <button type="button" class="btn" onclick={() => editing.slots.push({ id: newId(), when: '', coveredBy: '' })}>+ Add a time slot</button>
    </fieldset>
    {#if suggestions.length}<p class="small muted">Fewest recent covers: {suggestions.slice(0, 3).map((s) => `${s.name} (${s.covers})`).join(', ')}</p>{/if}
    <label>Note (no medical or personal details)<input bind:value={editing.note} /></label>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row wrap">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={() => (editing = null)}>Cancel</button>
      {#if editing.id}<button class="btn danger push" type="button" onclick={remove}>Delete</button>{/if}
    </div>
  </form>
{/if}

<h2 class="section-h">Coming up</h2>
{#if upcoming.length === 0}<p class="muted">No absences logged for today or later.</p>{/if}
<ul class="task-list">
  {#each upcoming as a (a.id)}
    <li class="card task" class:overdue={needsCoverage(a)}>
      <span class="time">{a.date === app.today ? 'Today' : formatLongDate(a.date)}</span>
      <button class="task-main" onclick={() => go('coverage', a.id)}>
        <span class="task-title">{name(a.staffId)} is out</span>
        <span class="small muted">{status(a)}{(a.slots || []).filter((s) => s.coveredBy).length ? ` · ${(a.slots || []).filter((s) => s.coveredBy).map((s) => `${s.when}: ${name(s.coveredBy)}`).join(', ')}` : ''}</span>
      </button>
      <CampusBadge campus={a.campus} />
    </li>
  {/each}
</ul>

{#if fairness.length}
  <section class="card">
    <h2>Who has covered (last 30 days)</h2>
    <ul class="plain fair-list">{#each fairness as s}<li><span>{s.name}</span><span class="bar"><span style="width: {Math.min(100, s.covers * 12)}%"></span></span><span>{s.covers}</span></li>{/each}</ul>
  </section>
{/if}

{#if past.length}
  <details class="card"><summary>Recent absences</summary>
    <ul class="plain small">{#each past as a}<li><button class="link" onclick={() => go('coverage', a.id)}>{formatLongDate(a.date)} · {name(a.staffId)} · {status(a)}</button></li>{/each}</ul>
  </details>
{/if}
