<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveIn, removeFrom } from '../../data/repo.js';
  import { addDays, formatLongDate, formatTime } from '../../data/dates.js';
  import { app, toast } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import { KINDS, clashFor, bookingConflicts } from './booking.js';

  const resQ = liveQuery(() => db.resources.toArray());
  const bookQ = liveQuery(() => db.bookings.toArray());
  let kind = $state('room');
  let day = $state(app.today);
  const resources = $derived(filterByView(app.view || 'both', ($resQ || []).filter((r) => r.kind === kind)).sort((a, b) => a.name.localeCompare(b.name)));
  const dayBookings = $derived(($bookQ || []).filter((b) => b.date === day).sort((a, b) => a.start.localeCompare(b.start)));
  const conflicts = $derived(bookingConflicts(dayBookings));
  const inConflict = (id) => conflicts.some(([a, b]) => a.id === id || b.id === id);
  const label = $derived(KINDS.find((k) => k[0] === kind)[1]);
  const singular = { room: 'room', testing: 'testing space', cart: 'cart' };

  let adding = $state(null);
  let booking = $state(null);
  let error = $state('');
  const campusDefault = () => (app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'idyllwild');

  async function saveResource(e) {
    e.preventDefault();
    try {
      await saveIn('resources', $state.snapshot(adding), { required: ['name'], labels: { name: 'a name' } });
      toast('Added.'); adding = null; error = '';
    } catch (err) { error = err.message; }
  }
  async function removeResource(r) {
    if (!confirm(`Remove ${r.name}? Its bookings stay in your backup history.`)) return;
    for (const b of ($bookQ || []).filter((x) => x.resourceId === r.id)) await removeFrom('bookings', b.id);
    await removeFrom('resources', r.id);
  }
  function startBooking(r) { booking = { resourceId: r.id, campus: r.campus, date: day, start: '08:30', end: '09:30', who: '', purpose: '' }; error = ''; }
  const clash = $derived(booking ? clashFor(booking, $bookQ || []) : null);
  async function saveBooking(e) {
    e.preventDefault();
    if (booking.end <= booking.start) { error = 'The end time must be after the start time.'; return; }
    if (clash && !confirm(`This overlaps with ${clash.who || 'another booking'} (${formatTime(clash.start)}–${formatTime(clash.end)}). Book anyway?`)) return;
    try {
      await saveIn('bookings', $state.snapshot(booking), { date: true, required: ['who'], labels: { who: 'who it is for' } });
      toast('Booked.'); booking = null; error = '';
    } catch (err) { error = err.message; }
  }
</script>

<div class="page-head">
  <div>
    <h1>Rooms, testing and carts</h1>
    <p class="muted">See what is booked and spot double-bookings before they happen.</p>
  </div>
  <button class="btn primary" onclick={() => { adding = { name: '', kind, campus: campusDefault(), capacity: '', notes: '' }; error = ''; }}>+ Add {singular[kind]}</button>
</div>

<div class="row wrap filter-row">
  <div class="row wrap" role="group" aria-label="Type">
    {#each KINDS as [k, l]}<button class="chip" class:active={kind === k} aria-pressed={kind === k} onclick={() => (kind = k)}>{l}</button>{/each}
  </div>
  <div class="row push day-pick">
    <button class="link" aria-label="Previous day" onclick={() => (day = addDays(day, -1))}>‹</button>
    <label class="sr-only" for="res-day">Day</label>
    <input id="res-day" type="date" bind:value={day} />
    <button class="link" aria-label="Next day" onclick={() => (day = addDays(day, 1))}>›</button>
  </div>
</div>

{#if conflicts.length}<p class="card overdue" role="alert">Heads up: {conflicts.length} double-booking{conflicts.length > 1 ? 's' : ''} on {formatLongDate(day)}.</p>{/if}

{#if adding}
  <form class="card form" onsubmit={saveResource} aria-label="Add {singular[kind]}">
    <div class="form-row">
      <label>Name<input bind:value={adding.name} placeholder={kind === 'cart' ? 'e.g. Cart A (30 devices)' : 'e.g. Library, Room 12'} /></label>
      <label>Campus<select bind:value={adding.campus}><option value="cottonwood">Cottonwood</option><option value="idyllwild">Idyllwild</option></select></label>
      <label>{kind === 'cart' ? 'Devices' : 'Seats'}<input type="number" min="0" bind:value={adding.capacity} /></label>
    </div>
    <label>Notes<input bind:value={adding.notes} placeholder="Where the key is, charging notes…" /></label>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row wrap"><button class="btn primary" type="submit">Save</button><button class="btn" type="button" onclick={() => (adding = null)}>Cancel</button></div>
  </form>
{/if}

{#if resources.length === 0}
  <p class="card muted">No {label.toLowerCase()} yet. Add one to start booking.</p>
{:else}
  <div class="res-grid">
    {#each resources as r (r.id)}
      {@const bs = dayBookings.filter((b) => b.resourceId === r.id)}
      <section class="card res-card">
        <div class="row"><h2>{r.name}</h2><span class="push"><CampusBadge campus={r.campus} /></span></div>
        {#if r.capacity || r.notes}<p class="small muted">{r.capacity ? `${r.capacity} ${kind === 'cart' ? 'devices' : 'seats'}` : ''}{r.capacity && r.notes ? ' · ' : ''}{r.notes || ''}</p>{/if}
        {#if bs.length === 0}<p class="small muted">Free all day.</p>{/if}
        <ul class="plain res-bookings">
          {#each bs as b (b.id)}
            <li class:clash={inConflict(b.id)}>
              <span class="time">{formatTime(b.start)}–{formatTime(b.end)}</span>
              <span>{b.who}{b.purpose ? ` · ${b.purpose}` : ''}</span>
              <button class="link small" aria-label="Cancel booking for {b.who}" onclick={async () => { await removeFrom('bookings', b.id); toast('Booking removed.'); }}>✕</button>
            </li>
          {/each}
        </ul>
        <div class="row wrap">
          <button class="btn" onclick={() => startBooking(r)}>Book</button>
          <button class="link small push" onclick={() => removeResource(r)}>Remove</button>
        </div>
        {#if booking?.resourceId === r.id}
          <form class="assign-form" onsubmit={saveBooking} aria-label="Book {r.name}">
            <div class="form-row">
              <label>Date<input type="date" bind:value={booking.date} /></label>
              <label>From<input type="time" bind:value={booking.start} /></label>
              <label>To<input type="time" bind:value={booking.end} /></label>
            </div>
            <label>For<input bind:value={booking.who} placeholder="Teacher or group" /></label>
            <label>What for<input bind:value={booking.purpose} placeholder="e.g. State testing, Grade 4 research" /></label>
            {#if clash}<p class="small form-error">Overlaps with {clash.who} ({formatTime(clash.start)}–{formatTime(clash.end)}).</p>{/if}
            {#if error}<p class="form-error" role="alert">{error}</p>{/if}
            <div class="row wrap"><button class="btn primary" type="submit">Save booking</button><button class="btn" type="button" onclick={() => (booking = null)}>Cancel</button></div>
          </form>
        {/if}
      </section>
    {/each}
  </div>
{/if}
