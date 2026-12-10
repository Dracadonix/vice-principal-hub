<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveIn, removeFrom, saveCommitment } from '../../data/repo.js';
  import { addDays, formatTime, formatShortDate, weekdayKey } from '../../data/dates.js';
  import { app, toast } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import CampusPicker from '../../ui/CampusPicker.svelte';
  import StaffList from '../staff/StaffList.svelte';
  import { dutyAssignee, mondayOf } from '../staff/staffLogic.js';

  const staffQ = liveQuery(() => db.staff.toArray());
  const dutyQ = liveQuery(() => db.duties.toArray());
  const eventsQ = liveQuery(() => db.commitments.where('date').aboveOrEqual(app.today).sortBy('date'));
  const staff = $derived($staffQ || []);
  const name = (id) => staff.find((s) => s.id === id)?.name || '—';
  const duties = $derived(filterByView(app.view || 'both', $dutyQ || []).sort((a, b) => (a.start || '').localeCompare(b.start || '')));
  const events = $derived(filterByView(app.view || 'both', $eventsQ || []).slice(0, 12));
  const DAYS = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri']];
  const week = $derived(DAYS.map(([k], i) => addDays(mondayOf(app.today), i)));

  function blank() {
    return { title: '', location: '', campus: app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'idyllwild', days: ['mon', 'tue', 'wed', 'thu', 'fri'], start: '', end: '', rotation: [], rotateEvery: 'week', startDate: mondayOf(app.today) };
  }
  let editing = $state(null);
  let error = $state('');
  async function save(e) {
    e?.preventDefault();
    try {
      await saveIn('duties', $state.snapshot(editing), { required: ['title', 'rotation', 'days'], labels: { title: 'a duty name', rotation: 'at least one person', days: 'at least one day' } });
      toast('Duty saved.'); editing = null; error = '';
    } catch (err) { error = err.message; }
  }
  async function remove() { if (!confirm('Delete this duty?')) return; await removeFrom('duties', editing.id); editing = null; }
  const toggleDay = (k) => (editing.days = editing.days.includes(k) ? editing.days.filter((d) => d !== k) : [...editing.days, k]);
  const toggleRot = (id) => (editing.rotation = editing.rotation.includes(id) ? editing.rotation.filter((d) => d !== id) : [...editing.rotation, id]);
  function moveRot(i, d) { const r = editing.rotation; const j = i + d; if (j < 0 || j >= r.length) return; [r[i], r[j]] = [r[j], r[i]]; }

  // Event assignments live on the calendar event itself.
  let assigning = $state(null);
  async function saveRoles() {
    const ev = $state.snapshot(assigning);
    ev.roles = (ev.roles || []).filter((r) => r.role.trim() || r.staffId);
    await saveCommitment(ev);
    toast('Assignments saved on the event.');
    assigning = null;
  }
</script>

<div class="page-head">
  <div>
    <h1>Duties and assignments</h1>
    <p class="muted">Recurring duties with a fair rotation, plus who is doing what at upcoming events.</p>
  </div>
  <button class="btn primary" onclick={() => { editing = blank(); error = ''; }} disabled={!staff.length}>+ New duty</button>
</div>

<StaffList />

{#if editing}
  <form class="card form" onsubmit={save} aria-label="Duty">
    <div class="form-row">
      <label>Duty<input bind:value={editing.title} placeholder="e.g. Morning drop-off" /></label>
      <label>Where<input bind:value={editing.location} placeholder="e.g. Front gate" /></label>
      <label>Campus<CampusPicker bind:value={editing.campus} id="duty-campus" /></label>
    </div>
    <div class="form-row">
      <label>Start<input type="time" bind:value={editing.start} /></label>
      <label>End<input type="time" bind:value={editing.end} /></label>
      <label>Rotate
        <select bind:value={editing.rotateEvery}><option value="week">Each week</option><option value="day">Each duty day</option></select>
      </label>
      <label>Rotation starts<input type="date" bind:value={editing.startDate} /></label>
    </div>
    <div class="row wrap" role="group" aria-label="Days">
      {#each DAYS as [k, l]}<button type="button" class="chip" class:active={editing.days.includes(k)} aria-pressed={editing.days.includes(k)} onclick={() => toggleDay(k)}>{l}</button>{/each}
    </div>
    <fieldset class="steps-edit">
      <legend>Rotation order</legend>
      <div class="row wrap">{#each staff as s}<button type="button" class="chip" class:active={editing.rotation.includes(s.id)} aria-pressed={editing.rotation.includes(s.id)} onclick={() => toggleRot(s.id)}>{s.name}</button>{/each}</div>
      <ol class="rot-list">
        {#each editing.rotation as id, i}
          <li>{name(id)} <button type="button" class="link" aria-label="Move {name(id)} up" onclick={() => moveRot(i, -1)}>↑</button><button type="button" class="link" aria-label="Move {name(id)} down" onclick={() => moveRot(i, 1)}>↓</button></li>
        {/each}
      </ol>
    </fieldset>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row wrap">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={() => (editing = null)}>Cancel</button>
      {#if editing.id}<button class="btn danger push" type="button" onclick={remove}>Delete</button>{/if}
    </div>
  </form>
{/if}

{#if duties.length}
  <section class="card">
    <h2>This week</h2>
    <div class="duty-table-wrap">
      <table class="duty-table">
        <thead><tr><th>Duty</th>{#each week as d}<th class:today={d === app.today}>{formatShortDate(d)}</th>{/each}</tr></thead>
        <tbody>
          {#each duties as du (du.id)}
            <tr>
              <th><button class="link" onclick={() => { editing = { ...$state.snapshot(du), days: [...du.days], rotation: [...du.rotation] }; error = ''; }}>{du.title}</button>
                <span class="small muted">{du.location}{du.start ? ` · ${formatTime(du.start)}` : ''}</span> <CampusBadge campus={du.campus} /></th>
              {#each week as d}{@const who = dutyAssignee(du, d)}<td class:today={d === app.today}>{who ? name(who) : ''}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if staff.length}
  <p class="card muted">No duties yet. Add one, pick the people, and the rotation fills itself in.</p>
{/if}

<section class="card">
  <h2>Event assignments</h2>
  {#if !events.length}<p class="muted small">No upcoming events on the calendar.</p>{/if}
  <ul class="plain">
    {#each events as ev (ev.id)}
      <li class="event-assign">
        <span><strong>{ev.title}</strong> <span class="small muted">{formatShortDate(ev.date)}{ev.start ? ` · ${formatTime(ev.start)}` : ''}</span></span>
        <span class="small">{(ev.roles || []).map((r) => `${r.role}: ${name(r.staffId)}`).join(' · ')}</span>
        <button class="link small" onclick={() => (assigning = { ...$state.snapshot(ev), roles: (ev.roles || []).map((r) => ({ ...r })) })}>Assign</button>
      </li>
    {/each}
  </ul>
  {#if assigning}
    <div class="form assign-form">
      <p><strong>{assigning.title}</strong></p>
      {#each assigning.roles as r, i}
        <div class="step-edit">
          <input aria-label="Role {i + 1}" bind:value={r.role} placeholder="e.g. Greeter, Sound, Clean-up" />
          <select aria-label="Person for role {i + 1}" bind:value={r.staffId}><option value="">Choose…</option>{#each staff as s}<option value={s.id}>{s.name}</option>{/each}</select>
          <button type="button" class="link" aria-label="Remove role" onclick={() => assigning.roles.splice(i, 1)}>✕</button>
        </div>
      {/each}
      <div class="row wrap">
        <button class="btn" onclick={() => assigning.roles.push({ role: '', staffId: '' })}>+ Add role</button>
        <button class="btn primary" onclick={saveRoles}>Save assignments</button>
        <button class="btn" onclick={() => (assigning = null)}>Cancel</button>
      </div>
    </div>
  {/if}
</section>
