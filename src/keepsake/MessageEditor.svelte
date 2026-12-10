<script>
  import { saveMessage, addPhoto, photosFor, deletePhoto, attribution, ROLES, NAME_DISPLAY, SOURCES } from './store.js';
  import { readPhoto, photoUrls } from './photos.js';
  import { toISODate } from '../data/dates.js';
  import { toast } from '../app/state.svelte.js';

  let { message = null, onsaved, ondone } = $props();

  const blank = { text: '', name: '', nameDisplay: 'full', role: 'Teacher', campus: 'neither', receivedOn: toISODate(), privateNote: '', consent: false, status: 'draft', featured: false, source: 'typed' };
  let m = $state({ ...blank, ...(message || {}) });
  let error = $state('');
  let photos = $state([]);
  let revokePhotos = () => {};

  async function loadPhotos() {
    revokePhotos();
    if (!m.id) { photos = []; return; }
    const r = photoUrls(await photosFor(m.id));
    photos = r.urls; revokePhotos = r.revoke;
  }
  $effect(() => { loadPhotos(); return () => revokePhotos(); });

  async function save(status, close = true) {
    error = '';
    try {
      const saved = await saveMessage({ ...$state.snapshot(m), status: status || m.status });
      m = { ...saved };
      onsaved?.(saved);
      toast(saved.status === 'approved' ? 'Saved and approved.' : 'Saved as a draft.');
      if (close) ondone?.();
      return saved;
    } catch (err) { error = err.message; }
  }
  async function choosePhoto(e) {
    const files = [...(e.currentTarget.files || [])];
    e.currentTarget.value = '';
    if (!files.length) return;
    if (!m.id && !(await save(null, false))) return;
    try {
      for (const f of files) await addPhoto(m.id, await readPhoto(f));
      toast(files.length === 1 ? 'Photo added.' : `${files.length} photos added.`);
    } catch (err) { error = err.message; }
    loadPhotos();
  }
  async function removePhoto(id) {
    if (!confirm('Remove this photo?')) return;
    await deletePhoto(id);
    loadPhotos();
  }
</script>

<form class="card form" onsubmit={(e) => { e.preventDefault(); save(); }}>
  <h2>{m.id ? 'Edit message' : 'Add a message'}</h2>
  <label>The message<textarea rows="7" bind:value={m.text} placeholder="Type it exactly as written, or paste it in."></textarea></label>
  <div class="form-row">
    <label>Sender's name<input bind:value={m.name} placeholder="Leave empty if anonymous" /></label>
    <label>Show the name as
      <select bind:value={m.nameDisplay}>{#each Object.entries(NAME_DISPLAY) as [k, l]}<option value={k}>{l}</option>{/each}</select>
    </label>
    <label>Role<select bind:value={m.role}>{#each ROLES as r}<option>{r}</option>{/each}</select></label>
  </div>
  <div class="form-row">
    <label>Campus
      <select bind:value={m.campus}>
        <option value="cottonwood">Cottonwood</option><option value="idyllwild">Idyllwild</option>
        <option value="both">Both</option><option value="neither">Neither / not a campus</option>
      </select>
    </label>
    <label>Date received<input type="date" bind:value={m.receivedOn} /></label>
    <label>Came in as<select bind:value={m.source}>{#each Object.entries(SOURCES) as [k, l]}<option value={k}>{l}</option>{/each}</select></label>
  </div>
  <label>Private note (only you ever see this)<textarea rows="2" bind:value={m.privateNote}></textarea></label>
  <label class="ks-check-row"><input type="checkbox" bind:checked={m.consent} /> The sender said it's okay to show this to her{m.nameDisplay !== 'anonymous' ? ' with their name' : ''}</label>
  <label class="ks-check-row"><input type="checkbox" bind:checked={m.featured} /> Feature it on her dashboard (after the reveal)</label>
  <p class="small muted">She will see it signed: “{attribution(m)}”.</p>

  <div>
    <h3>Photos of the handwritten original (optional)</h3>
    {#if photos.length}
      <div class="ks-photos">
        {#each photos as p (p.id)}
          <figure><img src={p.url} alt="Handwritten original" /><button type="button" class="link small" onclick={() => removePhoto(p.id)}>Remove</button></figure>
        {/each}
      </div>
    {/if}
    <label class="btn file-btn">Add a photo…<input type="file" accept="image/*" multiple onchange={choosePhoto} /></label>
    <p class="small muted">Photos stay on this device. They are shrunk a little to save space.</p>
  </div>

  {#if error}<p class="form-error" role="alert">{error}</p>{/if}
  <div class="row">
    <button class="btn" type="submit">{m.status === 'approved' ? 'Save' : 'Save as draft'}</button>
    {#if m.status !== 'approved'}<button class="btn primary" type="button" disabled={!m.consent} onclick={() => save('approved')}>Save and approve</button>{/if}
    <button class="link" type="button" onclick={() => ondone?.()}>Cancel</button>
  </div>
  {#if !m.consent}<p class="small muted">Approving needs the sender's permission ticked above.</p>{/if}
</form>

<style>
  .ks-check-row { flex-direction: row !important; align-items: center; gap: 0.5rem !important; color: var(--ink) !important; font-weight: 500 !important; }
  .ks-photos { display: flex; flex-wrap: wrap; gap: 0.7rem; margin-bottom: 0.6rem; }
  .ks-photos figure { margin: 0; display: flex; flex-direction: column; align-items: center; }
  .ks-photos img { width: 110px; height: 110px; object-fit: cover; border-radius: 8px; border: 1px solid var(--line); }
</style>
