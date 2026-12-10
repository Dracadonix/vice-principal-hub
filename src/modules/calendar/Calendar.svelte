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
  import { addDays } from '../../data/dates.js';
  import { holidaysBetween } from '../../data/holidays.js';
  import { parseICS, planImport, downloadICS } from './ics.js';
  import { live, startLive } from '../../app/live.svelte.js';
  startLive();

  let { arg } = $props();

  const KINDS = { meeting: 'Meeting', duty: 'Duty', event: 'Event', appointment: 'Appointment', other: 'Other' };
  const q = liveQuery(() => db.commitments.toArray());
  const sq = liveQuery(() => db.specialDays.toArray());
  const specials = $derived(($sq || []).filter((d) => visibleIn(app.view || 'both', d)));
  const visible = $derived(filterByView(app.view || 'both', $q || []));
  let showPast = $state(false);
  const holidaysOn = $derived(live.meta.holidayPrefs?.enabled !== false);
  const holidays = $derived(!holidaysOn ? [] : showPast ? holidaysBetween(addDays(app.today, -90), addDays(app.today, -1)) : holidaysBetween(app.today, addDays(app.today, 90)));

  const days = $derived.by(() => {
    const items = visible
      .filter((c) => (showPast ? c.date < app.today : c.date >= app.today))
      .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
    if (showPast) items.reverse();
    const map = new Map();
    const days = specials.filter((d) => (showPast ? d.date < app.today : d.date >= app.today));
    for (const d of days) if (!map.has(d.date)) map.set(d.date, []);
    for (const h of holidays) if (!map.has(h.date)) map.set(h.date, []);
    for (const c of items) { if (!map.has(c.date)) map.set(c.date, []); map.get(c.date).push(c); }
    return [...map.entries()].sort((a, b) => (showPast ? b[0].localeCompare(a[0]) : a[0].localeCompare(b[0])));
  });

  const overlapIds = $derived(new Set(findOverlaps(visible).flat().map((c) => c.id)));

  function blank() {
    return { title: '', campus: app.view === 'both' || !app.view ? 'shared' : app.view, date: app.today, start: '', end: '', location: '', kind: 'meeting', notes: '', countdown: false };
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

  // After saving, offer (never force) adding it to the phone's own calendar.
  let offerPhone = $state(null);

  async function submit(e) {
    e.preventDefault();
    try {
      const rec = await saveCommitment($state.snapshot(editing));
      toast(editing.id ? 'Commitment updated.' : 'Commitment added.');
      close();
      offerPhone = rec;
    } catch (err) { error = err.message; }
  }

  function addToPhone(c) {
    downloadICS([$state.snapshot(c)], `${(c.title || 'event').replace(/[^\w\- ]+/g, '').trim().slice(0, 40) || 'event'}.ics`);
    offerPhone = null;
  }

  // ---- Import and export (.ics) ----
  let importPlan = $state(null);
  let importCampus = $state('shared');
  let importError = $state('');
  let importEvents = [];

  async function pickFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    importError = ''; importPlan = null;
    if (!file) return;
    try {
      importEvents = parseICS(await file.text());
      replan();
    } catch (err) { importError = err.message; }
  }
  async function replan() {
    importPlan = planImport(importEvents, {
      today: app.today, campus: importCampus, existing: await db.commitments.toArray(),
      deletedUids: (await db.meta.get('icsDeletedUids'))?.value || [],
    });
  }
  async function confirmImport() {
    const plan = importPlan;
    importPlan = null;
    for (const r of plan.add) await saveCommitment({ ...r, campus: importCampus });
    toast(`Added ${plan.add.length} ${plan.add.length === 1 ? 'event' : 'events'} to your calendar.`);
  }
  function exportAll() {
    const all = ($q || []).filter((c) => c.date >= addDays(app.today, -365));
    if (!all.length) { toast('Nothing to export yet.'); return; }
    downloadICS(all, `ap-assistant-calendar-${app.today}.ics`);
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
    <label class="radio"><input type="checkbox" bind:checked={editing.countdown} /> Count down to this on Today</label>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row wrap">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={close}>Cancel</button>
      {#if editing.id}<button class="btn" type="button" onclick={() => addToPhone(editing)}>Add to my phone's calendar</button>{/if}
      {#if editing.id}<button class="btn danger push" type="button" onclick={remove}>Delete</button>{/if}
    </div>
  </form>
{/if}

{#if offerPhone}
  <div class="card offer" role="status">
    <p>Saved. Want it in your phone's calendar too?</p>
    <div class="row wrap">
      <button class="btn primary" onclick={() => addToPhone(offerPhone)}>Add to my phone's calendar</button>
      <button class="btn" onclick={() => (offerPhone = null)}>No thanks</button>
    </div>
  </div>
{/if}

{#if importError}<p class="card form-error" role="alert">{importError}</p>{/if}
{#if importPlan}
  <section class="card form" aria-label="Import calendar">
    <h2>Import calendar</h2>
    <p>
      {#if importPlan.add.length}Ready to add <strong>{importPlan.add.length}</strong> upcoming {importPlan.add.length === 1 ? 'event' : 'events'}.{:else}Nothing new to add.{/if}
      {#if importPlan.skipped.duplicate} {importPlan.skipped.duplicate} already here.{/if}
      {#if importPlan.skipped.past} {importPlan.skipped.past} in the past, skipped.{/if}
      {#if importPlan.skipped.deleted} {importPlan.skipped.deleted} you deleted before, left out.{/if}
    </p>
    {#if importPlan.add.length}
      <ul class="small import-list">{#each importPlan.add.slice(0, 8) as r}<li>{formatLongDate(r.date)}{r.start ? `, ${formatTime(r.start)}` : ''}: {r.title}</li>{/each}{#if importPlan.add.length > 8}<li>and {importPlan.add.length - 8} more</li>{/if}</ul>
      <label>Campus for these events<CampusPicker bind:value={importCampus} id="import-campus" /></label>
    {/if}
    <div class="row">
      {#if importPlan.add.length}<button class="btn primary" onclick={confirmImport}>Add {importPlan.add.length} {importPlan.add.length === 1 ? 'event' : 'events'}</button>{/if}
      <button class="btn" onclick={() => (importPlan = null)}>{importPlan.add.length ? 'Cancel' : 'Close'}</button>
    </div>
  </section>
{/if}

<div class="row wrap cal-files">
  <span class="btn file-btn">Import a calendar (.ics)<input type="file" accept=".ics,text/calendar" aria-label="Import a calendar file (.ics)" onchange={pickFile} /></span>
  <button class="btn" onclick={exportAll}>Export my calendar (.ics)</button>
</div>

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
    {#each holidays.filter((h) => h.date === date) as h (h.name)}
      <p class="holiday-note" class:observance={h.kind === 'observance'}>{h.kind === 'holiday' ? '🇺🇸' : '✦'} {h.name}{h.kind === 'holiday' ? ' · public holiday' : ''}</p>
    {/each}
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
              {#if c.countdown} · counting down{/if}
              {#if overlapIds.has(c.id)} · <strong class="warn">overlaps another commitment</strong>{/if}
            </span>
          </button>
          <CampusBadge campus={c.campus} />
        </li>
      {/each}
    </ul>{/if}
  </section>
{/each}
