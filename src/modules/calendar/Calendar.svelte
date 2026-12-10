<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveCommitment, deleteCommitment } from '../../data/repo.js';
  import { formatLongDate, formatTime } from '../../data/dates.js';
  import { findOverlaps } from '../../awareness/briefing.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import CampusPicker from '../../ui/CampusPicker.svelte';
  import SpecialDayForm from './SpecialDayForm.svelte';
  import { SPECIAL_TYPES } from '../../data/schedule.js';
  import { visibleIn } from '../../data/campus.js';

  let { arg } = $props();

  const KINDS = { meeting: 'Meeting', duty: 'Duty', event: 'Event', appointment: 'Appointment', other: 'Other' };
  const q = liveQuery(() => db.commitments.toArray());
  const sq = liveQuery(() => db.specialDays.toArray());
  const specials = $derived(($sq || []).filter((d) => visibleIn(app.view || 'both', d)));
  const visible = $derived(filterByView(app.view || 'both', $q || []));
  let showPast = $state(false);

  const days = $derived.by(() => {
    const items = visible
      .filter((c) => (showPast ? c.date < app.today : c.date >= app.today))
      .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
    if (showPast) items.reverse();
    const map = new Map();
    const days = specials.filter((d) => (showPast ? d.date < app.today : d.date >= app.today));
    for (const d of days) if (!map.has(d.date)) map.set(d.date, []);
    for (const c of items) { if (!map.has(c.date)) map.set(c.date, []); map.get(c.date).push(c); }
    return [...map.entries()].sort((a, b) => (showPast ? b[0].localeCompare(a[0]) : a[0].localeCompare(b[0])));
  });

  const overlapIds = $derived(new Set(findOverlaps(visible).flat().map((c) => c.id)));

  function blank() {
    return { title: '', campus: app.view === 'both' || !app.view ? 'shared' : app.view, date: app.today, start: '', end: '', location: '', kind: 'meeting', notes: '' };
  }

  let editing = $state(null);
  let error = $state('');

  let editingSpecial = $state(null);
  function blankSpecial() {
    return { date: app.today, campus: app.view === 'both' || !app.view ? 'shared' : app.view, type: 'minimum', title: '', start: '', scheduleMode: 'normal', periods: [], notes: '' };
  }
  $effect(() => {
    if (arg?.startsWith('special-') && $sq) {
      const d = $sq.find((x) => x.id === arg.slice(8));
      if (d) editingSpecial = { periods: [], ...d };
      return;
    }
    if (arg === 'new') { editing = blank(); error = ''; }
    else if (arg && $q) {
      const c = $q.find((x) => x.id === arg);
      if (c) { editing = { ...blank(), ...c }; error = ''; }
    }
  });

  async function submit(e) {
    e.preventDefault();
    try {
      await saveCommitment($state.snapshot(editing));
      toast(editing.id ? 'Commitment updated.' : 'Commitment added.');
      close();
    } catch (err) { error = err.message; }
  }

  function close() { editing = null; error = ''; if (arg) go('calendar'); }

  async function remove() {
    if (!confirm(`Delete "${editing.title}"? This cannot be undone.`)) return;
    await deleteCommitment(editing.id);
    toast('Commitment deleted.');
    close();
  }
</script>

<div class="page-head">
  <div>
    <h1>Calendar</h1>
    <p class="muted">Meetings, duties, appointments and events.</p>
  </div>
  <div class="quick">
    <button class="btn" onclick={() => { editingSpecial = blankSpecial(); editing = null; }}>+ Special day</button>
    <button class="btn primary" onclick={() => { editing = blank(); error = ''; editingSpecial = null; }}>+ New commitment</button>
  </div>
</div>

{#if editingSpecial}
  <SpecialDayForm bind:day={editingSpecial} onclose={() => { editingSpecial = null; if (arg) go('calendar'); }} />
{/if}

{#if editing}
  <form class="card form" onsubmit={submit} aria-label={editing.id ? 'Edit commitment' : 'New commitment'}>
    <h2>{editing.id ? 'Edit commitment' : 'New commitment'}</h2>
    <label>Title<input bind:value={editing.title} required /></label>
    <div class="form-row">
      <label>Campus<CampusPicker bind:value={editing.campus} id="c-campus" /></label>
      <label>Type<select bind:value={editing.kind}>{#each Object.entries(KINDS) as [k, l]}<option value={k}>{l}</option>{/each}</select></label>
    </div>
    <div class="form-row">
      <label>Date<input type="date" bind:value={editing.date} required /></label>
      <label>Start<input type="time" bind:value={editing.start} /></label>
      <label>End<input type="time" bind:value={editing.end} /></label>
    </div>
    <label>Location<input bind:value={editing.location} placeholder="Room, office, district office…" /></label>
    <label>Notes<textarea rows="2" bind:value={editing.notes}></textarea></label>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={close}>Cancel</button>
      {#if editing.id}<button class="btn danger push" type="button" onclick={remove}>Delete</button>{/if}
    </div>
  </form>
{/if}

<div class="tabs" role="tablist">
  <button role="tab" aria-selected={!showPast} class:active={!showPast} onclick={() => (showPast = false)}>Upcoming</button>
  <button role="tab" aria-selected={showPast} class:active={showPast} onclick={() => (showPast = true)}>Past</button>
</div>

{#if days.length === 0}
  <p class="card muted">{showPast ? 'Nothing in the past yet.' : 'Nothing scheduled. Add a meeting, duty, event or special day to see it here and in your daily briefing.'}</p>
{/if}

{#each days as [date, items] (date)}
  <section class="day">
    <h2 class="day-title">{date === app.today ? 'Today · ' : ''}{formatLongDate(date)}</h2>
    {#each specials.filter((d) => d.date === date) as d (d.id)}
      <button class="special-note special-btn" onclick={() => go('calendar', `special-${d.id}`)}>
        <strong>{SPECIAL_TYPES[d.type]}</strong>{d.title ? `: ${d.title}` : ''}{d.start ? ` · ${formatTime(d.start)}` : ''}
        {#if d.scheduleMode === 'wednesday'} · Wednesday schedule{:else if d.scheduleMode === 'custom'} · custom bell times{:else if d.scheduleMode === 'none'} · no bells{/if}
        <CampusBadge campus={d.campus} />
      </button>
    {/each}
    {#if items.length}<ul class="task-list">
      {#each items as c (c.id)}
        <li class="card task">
          <span class="time">{c.start ? formatTime(c.start) : 'All day'}</span>
          <button class="task-main" onclick={() => go('calendar', c.id)}>
            <span class="task-title">{c.title}</span>
            <span class="small muted">
              {KINDS[c.kind] || ''}{c.end ? ` · until ${formatTime(c.end)}` : ''}{c.location ? ` · ${c.location}` : ''}
              {#if overlapIds.has(c.id)} · <strong class="warn">overlaps another commitment</strong>{/if}
            </span>
          </button>
          <CampusBadge campus={c.campus} />
        </li>
      {/each}
    </ul>{/if}
  </section>
{/each}
