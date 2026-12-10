<script>
  import { liveQuery } from 'dexie';
  import { db } from '../data/db.js';
  import { listAll, getPublication, reveal, hide, setStatus, deleteMessage, attribution, NAME_DISPLAY, PUBLISHED } from './store.js';
  import { exportKeepsake, keepsakeFileName, validateKeepsake, importKeepsake, formRowsToDrafts, importFormDrafts } from './transfer.js';
  import { changePin } from './owner.js';
  import { formatShortDate } from '../data/dates.js';
  import { toast } from '../app/state.svelte.js';
  import MessageEditor from './MessageEditor.svelte';
  import KindWords from './KindWords.svelte';

  let { onlock } = $props();

  const msgsQ = liveQuery(() => listAll());
  const pubQ = liveQuery(() => getPublication());
  const photoCountQ = liveQuery(() => db.keepsakePhotos.toArray().then((ps) => ps.reduce((m, p) => ({ ...m, [p.messageId]: (m[p.messageId] || 0) + 1 }), {})));
  const msgs = $derived($msgsQ || []);
  const published = $derived($pubQ?.state === PUBLISHED);
  const photoCount = $derived($photoCountQ || {});
  const counts = $derived({
    drafts: msgs.filter((m) => m.status !== 'approved').length,
    approved: msgs.filter((m) => m.status === 'approved').length,
    noConsent: msgs.filter((m) => !m.consent).length,
    featured: msgs.filter((m) => m.status === 'approved' && m.featured).length,
  });

  let tab = $state('messages'); // messages | edit | import | preview | settings
  let filter = $state('all');
  let editing = $state(null);
  const shown = $derived(msgs.filter((m) => filter === 'all' || (filter === 'approved' ? m.status === 'approved' : m.status !== 'approved')));

  let revealWord = $state('');
  let error = $state('');

  async function doReveal() {
    error = '';
    if (!counts.approved && !confirm('No messages are approved yet, so the page would be empty. Reveal anyway?')) return;
    try { await reveal(revealWord); revealWord = ''; toast('Revealed. Kind Words is now in her menu.'); }
    catch (err) { error = err.message; }
  }
  async function doHide() {
    if (!confirm('Hide Kind Words again? Nothing is deleted.')) return;
    await hide();
    toast('Hidden again. All messages are kept.');
  }
  function edit(m) { editing = m; tab = 'edit'; }
  async function approve(m) {
    try { await setStatus(m.id, m.status === 'approved' ? 'draft' : 'approved'); }
    catch (err) { toast(err.message, 'error'); edit(m); }
  }
  async function remove(m) {
    if (!confirm('Delete this message and its photos? This cannot be undone.')) return;
    await deleteMessage(m.id);
    toast('Deleted.');
  }

  // ---- import / export ----
  let csvResult = $state(null);
  let fileCheck = $state(null);
  let fileData = null;

  function download(obj, name) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(obj)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function doExport() {
    download(await exportKeepsake(), keepsakeFileName());
    toast('Private file saved. Keep it somewhere she won\'t see it.');
  }
  async function chooseCSV(e) {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!f) return;
    csvResult = formRowsToDrafts(await f.text());
  }
  async function addCSV() {
    const r = await importFormDrafts(csvResult.drafts);
    toast(`Added ${r.added} as drafts${r.skipped ? `, skipped ${r.skipped} already here` : ''}.`);
    csvResult = null; tab = 'messages'; filter = 'drafts';
  }
  async function chooseFile(e) {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!f) return;
    try { fileData = JSON.parse(await f.text()); } catch { fileData = null; fileCheck = { ok: false, errors: ['That file is not readable.'] }; return; }
    fileCheck = validateKeepsake(fileData);
  }
  async function addFile() {
    try {
      const r = await importKeepsake(fileData);
      toast(`Added ${r.added} message${r.added === 1 ? '' : 's'} and ${r.photos} photo${r.photos === 1 ? '' : 's'}${r.skipped ? `. ${r.skipped} were already here and were left as they are` : ''}.`);
      fileCheck = null; fileData = null;
    } catch (err) { toast(err.message, 'error'); }
  }

  // ---- PIN ----
  let oldPin = $state(''), newPin = $state('');
  async function doChangePin(e) {
    e.preventDefault();
    try { await changePin(oldPin, newPin); oldPin = ''; newPin = ''; toast('PIN changed.'); }
    catch (err) { toast(err.message, 'error'); }
  }
  const excerpt = (t) => (t.length > 160 ? t.slice(0, 157) + '…' : t);
</script>

<div class="page-head">
  <div>
    <h1>Kind Words · private admin</h1>
    <p class="muted">Only you should see this page. It is not linked anywhere in her app.</p>
  </div>
  <button class="btn" onclick={onlock}>Lock</button>
</div>

<section class="card ks-status" class:live={published} aria-labelledby="ks-state">
  <div>
    <h2 id="ks-state">{published ? 'Revealed: she can see Kind Words' : 'Hidden: she cannot see Kind Words'}</h2>
    <p class="small muted">{counts.approved} approved · {counts.drafts} draft{counts.drafts === 1 ? '' : 's'} · {counts.featured} featured on her dashboard. Only approved messages with the sender's permission ever show.</p>
  </div>
  {#if published}
    <button class="btn" onclick={doHide}>Hide again</button>
  {:else}
    <div class="ks-reveal">
      <label class="small">Type REVEAL to unlock the button<input bind:value={revealWord} autocomplete="off" aria-label="Type REVEAL" /></label>
      <button class="btn primary" disabled={revealWord !== 'REVEAL'} onclick={doReveal}>Publish / Reveal Kind Words</button>
    </div>
  {/if}
  {#if error}<p class="form-error" role="alert">{error}</p>{/if}
</section>

<div class="tabs ks-tabs" role="tablist">
  {#each [['messages', `Messages (${msgs.length})`], ['edit', editing ? 'Edit message' : 'Add a message'], ['import', 'Import and move'], ['preview', 'Private preview'], ['settings', 'PIN and help']] as [k, label]}
    <button role="tab" aria-selected={tab === k} class:active={tab === k} onclick={() => { if (k === 'edit' && tab !== 'edit') editing = null; tab = k; }}>{label}</button>
  {/each}
</div>

{#if tab === 'messages'}
  <div class="ks-filter">
    {#each [['all', 'All'], ['drafts', 'Drafts'], ['approved', 'Approved']] as [k, l]}
      <button class="chip" class:active={filter === k} onclick={() => (filter = k)}>{l}</button>
    {/each}
  </div>
  {#if !shown.length}
    <p class="card muted">No messages here yet. Add one, or import the form responses.</p>
  {:else}
    <ul class="plain ks-list">
      {#each shown as m (m.id)}
        <li class="card ks-item">
          <div class="ks-main">
            <p class="ks-text">{excerpt(m.text)}</p>
            <p class="small muted">
              {m.name || 'No name'} → shown as “{attribution(m)}” ({NAME_DISPLAY[m.nameDisplay]}) · {m.role}{m.receivedOn ? ` · ${formatShortDate(m.receivedOn)}` : ''}{photoCount[m.id] ? ` · ${photoCount[m.id]} photo${photoCount[m.id] === 1 ? '' : 's'}` : ''}
            </p>
            <p class="small">
              <span class="ks-badge" class:ok={m.status === 'approved'}>{m.status === 'approved' ? 'Approved' : 'Draft'}</span>
              {#if !m.consent}<span class="ks-badge warn">No permission yet</span>{/if}
              {#if m.featured}<span class="ks-badge">Featured</span>{/if}
              {#if m.privateNote}<span class="ks-badge">Has a private note</span>{/if}
            </p>
          </div>
          <div class="ks-actions">
            <button class="btn" onclick={() => edit(m)}>Edit</button>
            <button class="btn" class:primary={m.status !== 'approved'} onclick={() => approve(m)}>{m.status === 'approved' ? 'Unpublish' : 'Approve'}</button>
            <button class="link small danger" onclick={() => remove(m)}>Delete</button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
{:else if tab === 'edit'}
  {#key editing?.id}
    <MessageEditor message={editing} onsaved={(m) => { editing = m; }} ondone={() => { editing = null; tab = 'messages'; }} />
  {/key}
{:else if tab === 'import'}
  <section class="card">
    <h2>Google Form responses</h2>
    <p class="small muted">In the form's Responses tab, open the spreadsheet, then File → Download → Comma-separated values (.csv). Choose that file here. Every response comes in as a <strong>draft</strong> for you to review. Running it again later only adds new responses.</p>
    <label class="btn file-btn">Choose the .csv file…<input type="file" accept=".csv,text/csv" onchange={chooseCSV} /></label>
    {#if csvResult}
      <div class="ks-check">
        {#if csvResult.drafts.length}
          <p><strong>{csvResult.drafts.length}</strong> response{csvResult.drafts.length === 1 ? '' : 's'} found · {csvResult.drafts.filter((d) => d.consent).length} with permission to share.</p>
        {/if}
        {#each csvResult.problems as p}<p class="small warn">{p}</p>{/each}
        {#if csvResult.drafts.length}<button class="btn primary" onclick={addCSV}>Add them as drafts</button>{/if}
        <button class="link" onclick={() => (csvResult = null)}>Cancel</button>
      </div>
    {/if}
  </section>
  <section class="card">
    <h2>Move to another device</h2>
    <p class="small muted">Save a private file with every message and photo, then import it on her device (in this same private page) when you're ready. This file is separate from the app's normal backup, which never contains Kind Words. Importing adds messages and never overwrites ones already there, and never reveals anything.</p>
    <div class="row">
      <button class="btn" onclick={doExport}>Save private file</button>
      <label class="btn file-btn">Import a private file…<input type="file" accept="application/json,.json" onchange={chooseFile} /></label>
    </div>
    {#if fileCheck}
      <div class="ks-check">
        {#if fileCheck.ok}
          <p>{fileCheck.counts.messages} messages and {fileCheck.counts.photos} photos in this file.</p>
          <button class="btn primary" onclick={addFile}>Add to this device</button>
        {:else}
          {#each fileCheck.errors as e}<p class="small form-error">{e}</p>{/each}
        {/if}
        <button class="link" onclick={() => { fileCheck = null; fileData = null; }}>Cancel</button>
      </div>
    {/if}
  </section>
{:else if tab === 'preview'}
  <p class="card small muted">This is exactly what she will see after the reveal: approved messages only, with names shown the way each sender chose.</p>
  <div class="ks-preview"><KindWords preview /></div>
{:else}
  <section class="card">
    <h2>Change PIN</h2>
    <form class="form" onsubmit={doChangePin}>
      <div class="form-row">
        <label>Current PIN<input type="password" bind:value={oldPin} autocomplete="off" /></label>
        <label>New PIN<input type="password" bind:value={newPin} autocomplete="off" /></label>
      </div>
      <div><button class="btn">Change PIN</button></div>
    </form>
  </section>
  <section class="card small">
    <h2>How hiding works</h2>
    <ul>
      <li>Until you press Reveal, nothing about Kind Words is loaded or shown in her app: no menu item, no dashboard card, no search result, no notification.</li>
      <li>It never reveals by itself: not by date, not by message count, not after an app update.</li>
      <li>Her normal backups never include it, and restoring a backup can't reveal or delete it.</li>
      <li>The PIN only keeps this page out of casual sight. It is stored on this device and is not strong security.</li>
      <li>The app's code is public on GitHub, but your messages are not: they live only in the browser where you type or import them.</li>
    </ul>
  </section>
{/if}

<style>
  .ks-status { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; border-left: 5px solid var(--muted); }
  .ks-status.live { border-left-color: var(--accent); }
  .ks-reveal { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.6rem; }
  .ks-reveal label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; color: var(--muted); }
  .ks-tabs { margin: 1rem 0; flex-wrap: wrap; }
  .ks-filter { display: flex; flex-wrap: wrap; margin-bottom: 0.8rem; gap: 0.4rem; }
  .ks-list { display: grid; gap: 0.7rem; list-style: none; padding: 0; margin: 0; }
  .ks-item { display: flex; flex-wrap: wrap; gap: 0.8rem; justify-content: space-between; }
  .ks-main { flex: 1 1 320px; }
  .ks-text { font-family: var(--serif); white-space: pre-line; }
  .ks-actions { display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap; }
  .ks-badge { display: inline-block; font-size: 0.75rem; font-weight: 650; padding: 2px 8px; border-radius: 999px; background: var(--surface-2); color: var(--muted); margin-right: 4px; }
  .ks-badge.ok { background: var(--accent-soft); color: var(--accent); }
  .ks-badge.warn { background: var(--warn-soft); color: var(--warn); }
  .ks-check { margin-top: 0.8rem; padding-top: 0.8rem; border-top: 1px solid var(--line); }
  .danger { color: var(--danger); }
  .ks-preview { border: 2px dashed var(--line); border-radius: var(--radius); padding: 1rem; }
</style>
