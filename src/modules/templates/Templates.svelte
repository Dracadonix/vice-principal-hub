<script>
  import { onMount } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { saveIn, removeFrom, getMeta, setMeta } from '../../data/repo.js';
  import { toast } from '../../app/state.svelte.js';
  import { STARTER_TEMPLATES, AUDIENCES } from './starter.js';
  import { placeholders, fill, mailtoLink } from './fill.js';

  const q = liveQuery(() => db.templates.toArray());
  const profileQ = liveQuery(() => db.meta.get('profile'));
  let audience = $state('all');
  const list = $derived(($q || []).filter((t) => audience === 'all' || t.audience === audience).sort((a, b) => a.title.localeCompare(b.title)));

  // Add the starter set once, the first time this page opens.
  onMount(async () => {
    if (!(await getMeta('templatesSeeded', false)) && (await db.templates.count()) === 0) {
      for (const t of STARTER_TEMPLATES) await saveIn('templates', { ...t }, { campus: false });
      await setMeta('templatesSeeded', true);
    }
  });

  let using = $state(null);   // the template being filled in
  let values = $state({});
  let editing = $state(null); // the template being edited
  let error = $state('');
  const fields = $derived(using ? placeholders(using.subject, using.body) : []);
  const subject = $derived(using ? fill(using.subject, values) : '');
  const body = $derived(using ? fill(using.body, values) : '');
  const blanksLeft = $derived(placeholders(subject, body).length);

  function use(t) {
    using = t; editing = null;
    const name = $profileQ?.value?.name;
    values = name ? { 'Your name': name } : {};
  }
  async function copy() {
    try { await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`); toast('Copied. Paste it into your email.'); }
    catch { toast('Copy did not work here. Select the text and copy it instead.'); }
  }
  function blank() { return { title: '', audience: 'parent', subject: '', body: '' }; }
  async function save(e) {
    e.preventDefault();
    try {
      await saveIn('templates', $state.snapshot(editing), { campus: false, required: ['title', 'body'], labels: { title: 'a name', body: 'the message' } });
      toast('Template saved.'); editing = null; error = '';
    } catch (err) { error = err.message; }
  }
  async function remove() {
    if (!confirm('Delete this template?')) return;
    await removeFrom('templates', editing.id); editing = null;
  }
</script>

<div class="page-head">
  <div>
    <h1>Email templates</h1>
    <p class="muted">Fill in the blanks, then copy it or open it in Mail. Nothing is sent or saved from here.</p>
  </div>
  <button class="btn primary" onclick={() => { editing = blank(); using = null; error = ''; }}>+ New template</button>
</div>

<div class="row wrap filter-row" role="group" aria-label="Who it's for">
  <button class="chip" class:active={audience === 'all'} aria-pressed={audience === 'all'} onclick={() => (audience = 'all')}>All</button>
  {#each AUDIENCES as [k, l]}<button class="chip" class:active={audience === k} aria-pressed={audience === k} onclick={() => (audience = k)}>{l}</button>{/each}
</div>

{#if editing}
  <form class="card form" onsubmit={save} aria-label="Edit template">
    <div class="form-row">
      <label>Name<input bind:value={editing.title} /></label>
      <label>For<select bind:value={editing.audience}>{#each AUDIENCES as [k, l]}<option value={k}>{l}</option>{/each}</select></label>
    </div>
    <label>Subject<input bind:value={editing.subject} /></label>
    <label>Message<textarea rows="10" bind:value={editing.body}></textarea></label>
    <p class="small muted">Put anything you want to fill in later in [square brackets], like [Parent name].</p>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row wrap">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={() => (editing = null)}>Cancel</button>
      {#if editing.id}<button class="btn danger push" type="button" onclick={remove}>Delete</button>{/if}
    </div>
  </form>
{/if}

{#if using}
  <section class="card tpl-use" aria-label="Fill in {using.title}">
    <div class="row wrap"><h2>{using.title}</h2><button class="link push" onclick={() => (using = null)}>Close</button></div>
    <div class="tpl-cols">
      <div class="tpl-fields">
        {#each fields as f}
          <label>{f}<input value={values[f] || ''} oninput={(e) => (values = { ...values, [f]: e.target.value })} /></label>
        {/each}
        <p class="small muted">Use first names only for students. Avoid private details in email.</p>
      </div>
      <div class="tpl-preview">
        <p class="small muted">Subject</p>
        <p class="tpl-subject">{subject}</p>
        <pre class="tpl-body">{body}</pre>
      </div>
    </div>
    {#if blanksLeft}<p class="small muted">{blanksLeft} blank{blanksLeft > 1 ? 's' : ''} still in [brackets].</p>{/if}
    <div class="row wrap">
      <button class="btn primary" onclick={copy}>Copy</button>
      <a class="btn" href={mailtoLink(subject, body)}>Open in Mail</a>
    </div>
  </section>
{/if}

<div class="tpl-grid">
  {#each list as t (t.id)}
    <section class="card tpl-card">
      <p class="tpl-aud">{AUDIENCES.find((a) => a[0] === t.audience)?.[1]}</p>
      <h2>{t.title}</h2>
      <p class="small muted tpl-snip">{t.body.slice(0, 110)}…</p>
      <div class="row wrap">
        <button class="btn primary" onclick={() => use(t)}>Use</button>
        <button class="btn" onclick={() => { editing = { ...t }; using = null; error = ''; }}>Edit</button>
      </div>
    </section>
  {/each}
</div>
