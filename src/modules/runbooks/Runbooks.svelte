<script>
  import { onDestroy } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveIn, removeFrom, newId } from '../../data/repo.js';
  import { formatLongDate, formatTime } from '../../data/dates.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import CampusPicker from '../../ui/CampusPicker.svelte';
  import { STARTER_RUNBOOKS } from './starter.js';

  let { arg } = $props();
  const rbQ = liveQuery(() => db.runbooks.toArray());
  const logQ = liveQuery(() => db.drillLogs.orderBy('date').reverse().toArray());
  const runbooks = $derived(filterByView(app.view || 'both', $rbQ || []).sort((a, b) => a.title.localeCompare(b.title)));
  const logsFor = (id) => ($logQ || []).filter((l) => l.runbookId === id);

  let editing = $state(null);
  let error = $state('');
  let running = $state(null); // { runbook, done: Set ids, startedAt, notes }
  let elapsed = $state(0);
  let tick = null;
  onDestroy(() => clearInterval(tick));

  async function addStarters() {
    for (const r of STARTER_RUNBOOKS) await saveIn('runbooks', { ...r, campus: 'shared', notes: '', steps: r.steps.map((x) => ({ ...x })) });
    toast('Starter checklists added. Edit them to match your school\'s plan.');
  }
  function blank() { return { title: '', kind: 'other', campus: app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'shared', steps: [{ id: newId(), text: '' }], notes: '' }; }
  async function save(e) {
    e?.preventDefault();
    try {
      const rec = $state.snapshot(editing);
      rec.steps = rec.steps.filter((s) => s.text.trim());
      await saveIn('runbooks', rec, { required: ['title', 'steps'], labels: { title: 'a title', steps: 'at least one step' } });
      toast('Runbook saved.'); editing = null; error = '';
    } catch (err) { error = err.message; }
  }
  async function remove(r) {
    if (!confirm(`Delete "${r.title}"? Drill logs for it are kept.`)) return;
    await removeFrom('runbooks', r.id); editing = null; toast('Deleted.');
  }
  function move(i, d) { const s = editing.steps; const j = i + d; if (j < 0 || j >= s.length) return; [s[i], s[j]] = [s[j], s[i]]; }

  function start(r) {
    running = { runbook: r, done: [], startedAt: new Date(), notes: '' };
    elapsed = 0; clearInterval(tick);
    tick = setInterval(() => (elapsed = Math.floor((Date.now() - running.startedAt) / 1000)), 1000);
  }
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function toggleStep(id) { running.done = running.done.includes(id) ? running.done.filter((x) => x !== id) : [...running.done, id]; }
  async function finish(save) {
    clearInterval(tick);
    if (save) {
      const r = running.runbook; const t = running.startedAt;
      await saveIn('drillLogs', {
        runbookId: r.id, title: r.title, campus: r.campus === 'shared' && (app.view === 'cottonwood' || app.view === 'idyllwild') ? app.view : r.campus,
        date: app.today, start: `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`,
        durationSec: elapsed, stepsDone: running.done.length, stepsTotal: r.steps.length, notes: running.notes,
      }, { date: true });
      toast('Drill logged.');
    }
    running = null;
  }
</script>

<div class="page-head">
  <div>
    <h1>Drill runbooks</h1>
    <p class="muted">Your own checklists for drills. Your school's official safety plan always comes first.</p>
  </div>
  {#if !running}<button class="btn primary" onclick={() => { editing = blank(); error = ''; }}>+ New runbook</button>{/if}
</div>

{#if running}
  <section class="card run-card" aria-label="Running drill">
    <div class="row wrap">
      <h2>{running.runbook.title}</h2>
      <span class="run-clock push" role="timer">{mmss(elapsed)}</span>
    </div>
    <ol class="run-steps">
      {#each running.runbook.steps as st}
        <li><label class:done={running.done.includes(st.id)}><input type="checkbox" checked={running.done.includes(st.id)} onchange={() => toggleStep(st.id)} /> {st.text}</label></li>
      {/each}
    </ol>
    <label>Notes for next time<textarea rows="2" bind:value={running.notes}></textarea></label>
    <div class="row wrap">
      <button class="btn primary" onclick={() => finish(true)}>Finish and log drill</button>
      <button class="btn" onclick={() => finish(false)}>Cancel without logging</button>
    </div>
  </section>
{:else if editing}
  <form class="card form" onsubmit={save} aria-label="Runbook">
    <div class="form-row">
      <label>Title<input bind:value={editing.title} /></label>
      <label>Campus<CampusPicker bind:value={editing.campus} id="rb-campus" /></label>
    </div>
    <fieldset class="steps-edit">
      <legend>Steps</legend>
      {#each editing.steps as st, i (st.id)}
        <div class="step-edit">
          <span class="step-n">{i + 1}</span>
          <input aria-label="Step {i + 1}" bind:value={st.text} />
          <button type="button" class="link" aria-label="Move step {i + 1} up" onclick={() => move(i, -1)}>↑</button>
          <button type="button" class="link" aria-label="Move step {i + 1} down" onclick={() => move(i, 1)}>↓</button>
          <button type="button" class="link" aria-label="Remove step {i + 1}" onclick={() => (editing.steps = editing.steps.filter((x) => x.id !== st.id))}>✕</button>
        </div>
      {/each}
      <button type="button" class="btn" onclick={() => editing.steps.push({ id: newId(), text: '' })}>+ Add step</button>
    </fieldset>
    <label>Notes (locations, who does what)<textarea rows="3" bind:value={editing.notes}></textarea></label>
    {#if error}<p class="form-error" role="alert">{error}</p>{/if}
    <div class="row wrap">
      <button class="btn primary" type="submit">Save</button>
      <button class="btn" type="button" onclick={() => (editing = null)}>Cancel</button>
      {#if editing.id}<button class="btn danger push" type="button" onclick={() => remove(editing)}>Delete</button>{/if}
    </div>
  </form>
{/if}

{#if !running}
  {#if runbooks.length === 0}
    <section class="card">
      <p>No runbooks yet. Start from generic checklists for fire, earthquake, lockdown, shelter in place and evacuation, then edit them to match your school's plan.</p>
      <button class="btn primary" onclick={addStarters}>Add starter checklists</button>
    </section>
  {:else}
    <div class="rb-grid">
      {#each runbooks as r (r.id)}
        {@const logs = logsFor(r.id)}
        <section class="card rb-card">
          <div class="row"><h2>{r.title}</h2><span class="push"><CampusBadge campus={r.campus} /></span></div>
          <p class="small muted">{r.steps.length} steps{logs.length ? ` · last run ${formatLongDate(logs[0].date)} (${mmss(logs[0].durationSec)})` : ' · not run yet'}</p>
          <div class="row wrap">
            <button class="btn primary" onclick={() => start(r)}>Start drill</button>
            <button class="btn" onclick={() => { editing = { ...$state.snapshot(r), steps: r.steps.map((s) => ({ ...s })) }; error = ''; }}>Edit</button>
          </div>
          {#if logs.length}
            <details class="rb-logs"><summary class="small">Drill log ({logs.length})</summary>
              <ul class="plain small">
                {#each logs as l}<li>{formatLongDate(l.date)}{l.start ? ` · ${formatTime(l.start)}` : ''} · {mmss(l.durationSec)} · {l.stepsDone}/{l.stepsTotal} steps{l.notes ? ` · ${l.notes}` : ''}</li>{/each}
              </ul>
            </details>
          {/if}
        </section>
      {/each}
    </div>
  {/if}
{/if}
