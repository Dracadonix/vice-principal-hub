<script>
  // A small staff directory used by coverage, duties and assignments.
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveIn, removeFrom } from '../../data/repo.js';
  import { app, toast } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import CampusPicker from '../../ui/CampusPicker.svelte';

  const q = liveQuery(() => db.staff.toArray());
  const list = $derived(filterByView(app.view || 'both', $q || []).sort((a, b) => a.name.localeCompare(b.name)));
  let open = $state(false);
  let draft = $state({ name: '', role: '', campus: 'shared' });
  let error = $state('');

  async function add(e) {
    e.preventDefault();
    const rec = { ...$state.snapshot(draft), name: draft.name.trim() };
    draft = { name: '', role: '', campus: draft.campus };
    try {
      await saveIn('staff', rec, { required: ['name'], labels: { name: 'a name' } });
      error = '';
      toast(`Added ${rec.name}.`);
    } catch (err) { error = err.message; draft = rec; }
  }
  async function remove(s) {
    if (!confirm(`Remove ${s.name} from the staff list? Past coverage and duties keep their history.`)) return;
    await removeFrom('staff', s.id);
  }
</script>

<section class="card staff-card">
  <button class="link" aria-expanded={open} onclick={() => (open = !open)}>{open ? 'Hide' : 'Edit'} staff list ({($q || []).length})</button>
  {#if open}
    <form class="form-row staff-add" onsubmit={add} aria-label="Add staff member">
      <label>Name<input bind:value={draft.name} placeholder="e.g. Ms. Rivera" /></label>
      <label>Role<input bind:value={draft.role} placeholder="2nd grade, PE, office…" /></label>
      <label>Campus<CampusPicker bind:value={draft.campus} id="staff-campus" /></label>
      <button class="btn primary" type="submit">Add</button>
    </form>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <ul class="plain staff-list">
      {#each list as s (s.id)}
        <li><span>{s.name}{s.role ? ` · ${s.role}` : ''}</span><CampusBadge campus={s.campus} /><button class="link small" aria-label="Remove {s.name}" onclick={() => remove(s)}>✕</button></li>
      {/each}
    </ul>
  {/if}
</section>
