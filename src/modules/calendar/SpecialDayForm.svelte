<script>
  import { saveSpecialDay, deleteSpecialDay } from '../../data/repo.js';
  import { SPECIAL_TYPES, SCHEDULE_MODES } from '../../data/schedule.js';
  import { toast } from '../../app/state.svelte.js';
  import CampusPicker from '../../ui/CampusPicker.svelte';

  let { day = $bindable(), onclose } = $props();
  let error = $state('');

  function addPeriod() { day.periods = [...(day.periods || []), { name: '', start: '', end: '' }]; }
  function removePeriod(i) { day.periods = day.periods.filter((_, j) => j !== i); }

  async function submit(e) {
    e.preventDefault();
    try {
      await saveSpecialDay($state.snapshot(day));
      toast(day.id ? 'Special day updated.' : 'Special day added. Normal schedules are unchanged.');
      onclose();
    } catch (err) { error = err.message; }
  }
  async function remove() {
    if (!confirm('Delete this special day? The normal schedule will apply again.')) return;
    await deleteSpecialDay(day.id);
    toast('Special day deleted.');
    onclose();
  }
</script>

<form class="card form" onsubmit={submit} aria-label={day.id ? 'Edit special day' : 'New special day'}>
  <h2>{day.id ? 'Edit special day' : 'New special day'}</h2>
  <div class="form-row">
    <label>Date<input type="date" bind:value={day.date} required /></label>
    <label>Campus<CampusPicker bind:value={day.campus} id="sd-campus" /></label>
    <label>Kind of day
      <select bind:value={day.type}>{#each Object.entries(SPECIAL_TYPES) as [k, l]}<option value={k}>{l}</option>{/each}</select>
    </label>
  </div>
  <div class="form-row">
    <label>Title (optional)<input bind:value={day.title} placeholder="Winter assembly, Fire drill, Parent conferences…" /></label>
    <label>Time (optional)<input type="time" bind:value={day.start} /></label>
  </div>
  <label>Bell schedule that day
    <select bind:value={day.scheduleMode}>{#each Object.entries(SCHEDULE_MODES) as [k, l]}<option value={k}>{l}</option>{/each}</select>
  </label>
  {#if day.scheduleMode === 'custom'}
    {#each day.periods || [] as p, i}
      <div class="form-row period-row">
        <label>Period<input bind:value={p.name} required /></label>
        <label>Start<input type="time" bind:value={p.start} required /></label>
        <label>End<input type="time" bind:value={p.end} required /></label>
        <button type="button" class="link" onclick={() => removePeriod(i)}>Remove</button>
      </div>
    {/each}
    <button type="button" class="link" onclick={addPeriod}>+ Add period</button>
  {/if}
  <label>Notes<textarea rows="2" bind:value={day.notes}></textarea></label>
  {#if error}<p class="form-error" role="alert">{error}</p>{/if}
  <div class="row">
    <button class="btn primary" type="submit">Save</button>
    <button class="btn" type="button" onclick={onclose}>Cancel</button>
    {#if day.id}<button class="btn danger push" type="button" onclick={remove}>Delete</button>{/if}
  </div>
</form>
