<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { buildBackup, validateBackup, restoreBackup, backupFileName } from '../../backup/backup.js';
  import { setMeta } from '../../data/repo.js';
  import { toast } from '../../app/state.svelte.js';

  const lastBackupQ = liveQuery(() => db.meta.get('lastBackupAt'));
  const pointsQ = liveQuery(() => db.restorePoints.orderBy('createdAt').reverse().toArray());

  let pending = $state(null); // { file, check, name }
  let mode = $state('add');
  let busy = $state(false);

  function download(obj, name) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function exportNow() {
    const backup = await buildBackup();
    download(backup, backupFileName());
    await setMeta('lastBackupAt', backup.exportedAt);
    toast('Backup downloaded. Keep it somewhere safe, like your email or cloud drive.');
  }

  async function chooseFile(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    let parsed;
    try { parsed = JSON.parse(await f.text()); }
    catch { pending = { name: f.name, check: { ok: false, errors: ['This file is not valid JSON, so it cannot be a backup.'], counts: {} } }; return; }
    pending = { name: f.name, file: parsed, check: validateBackup(parsed) };
    mode = 'add';
  }

  async function confirmRestore() {
    const msg = mode === 'replace'
      ? 'Replace ALL current data with this backup? A safety copy of your current data is saved first.'
      : 'Add the records from this backup? Existing records will not be changed.';
    if (!confirm(msg)) return;
    busy = true;
    try {
      const r = await restoreBackup(pending.file, mode);
      toast(mode === 'replace' ? 'Backup restored.' : `Added ${r.added} records. ${r.skipped.length} already existed and were left alone.`);
      pending = null;
    } catch (err) {
      toast(err.message, 'error');
    } finally { busy = false; }
  }
</script>

<section class="card">
  <h2>Backup and restore</h2>
  <p class="small muted">
    Your data lives only on this device. Download a backup now and then.
    {#if $lastBackupQ?.value}Last backup: {new Date($lastBackupQ.value).toLocaleString()}.{:else}No backup yet.{/if}
  </p>
  <div class="row wrap">
    <button class="btn primary" onclick={exportNow}>Download backup</button>
    <label class="btn file-btn">Restore from a file…<input type="file" accept="application/json,.json" onchange={chooseFile} /></label>
  </div>

  {#if pending}
    <div class="restore-box" class:bad={!pending.check.ok}>
      <h3>{pending.name}</h3>
      {#if !pending.check.ok}
        <p role="alert"><strong>This file can't be restored.</strong> Nothing was changed.</p>
        <ul class="small">{#each pending.check.errors as e}<li>{e}</li>{/each}</ul>
        <button class="btn" onclick={() => (pending = null)}>Close</button>
      {:else}
        <p class="small">Exported {new Date(pending.file.exportedAt).toLocaleString()}. Contains {pending.check.counts.tasks} tasks, {pending.check.counts.commitments} commitments, {pending.check.counts.bellSchedules} bell schedules.</p>
        <fieldset>
          <legend class="small">How should it be restored?</legend>
          <label class="radio"><input type="radio" bind:group={mode} value="add" /> Add new records only (nothing here is overwritten)</label>
          <label class="radio"><input type="radio" bind:group={mode} value="replace" /> Replace everything on this device with the backup</label>
        </fieldset>
        <div class="row">
          <button class="btn primary" disabled={busy} onclick={confirmRestore}>Restore</button>
          <button class="btn" onclick={() => (pending = null)}>Cancel</button>
        </div>
      {/if}
    </div>
  {/if}

  {#if $pointsQ?.length}
    <h3>Safety copies</h3>
    <p class="small muted">Saved automatically before each restore. The newest 3 are kept.</p>
    <ul class="plain">
      {#each $pointsQ as p (p.id)}
        <li class="row"><span class="small">{new Date(p.createdAt).toLocaleString()} · {p.reason}</span>
          <button class="link" onclick={() => download(p.snapshot, `safety-copy-${p.createdAt.slice(0, 10)}.json`)}>Download</button></li>
      {/each}
    </ul>
  {/if}
</section>
