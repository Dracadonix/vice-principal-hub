<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { addDays, formatShortDate, formatLongDate } from '../../data/dates.js';
  import { app } from '../../app/state.svelte.js';
  import { mondayOf } from '../staff/staffLogic.js';
  import { weeklySummary, COLUMNS } from './summary.js';

  const TABLES = ['tasks', 'commitments', 'walkthroughs', 'checkIns', 'shoutOuts', 'wins', 'absences', 'drillLogs', 'meetings', 'specialDays'];
  const q = liveQuery(async () => Object.fromEntries(await Promise.all(TABLES.map(async (t) => [t, await db.table(t).toArray()]))));
  let monday = $state(mondayOf(app.today));
  const s = $derived($q ? weeklySummary($q, monday, app.today) : null);
  const isThisWeek = $derived(monday === mondayOf(app.today));
</script>

<div class="page-head">
  <div>
    <h1>Weekly summary</h1>
    <p class="muted">A look at the week across both campuses. Counts only; nothing here changes your records.</p>
  </div>
  <button class="btn no-print" onclick={() => window.print()}>Print</button>
</div>

<div class="row wrap day-pick no-print">
  <button class="link" aria-label="Previous week" onclick={() => (monday = addDays(monday, -7))}>‹</button>
  <strong>Week of {formatShortDate(monday)}{isThisWeek ? ' (this week)' : ''}</strong>
  <button class="link" aria-label="Next week" onclick={() => (monday = addDays(monday, 7))}>›</button>
  {#if !isThisWeek}<button class="link small" onclick={() => (monday = mondayOf(app.today))}>This week</button>{/if}
</div>

{#if s}
  <section class="card print-area">
    <div class="duty-table-wrap">
      <table class="duty-table summary-table">
        <thead><tr><th></th>{#each COLUMNS as [, l]}<th>{l}</th>{/each}</tr></thead>
        <tbody>
          {#each s.rows as [label, c]}
            <tr><th>{label}</th>{#each COLUMNS as [k]}<td class:zero={!c[k]} class:total={k === 'all'}>{c[k]}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <div class="dash-grid">
    <section class="card">
      <h2>Right now</h2>
      <ul class="plain summary-now">
        <li><strong>{s.now.open.all}</strong> open tasks <span class="small muted">(Cottonwood {s.now.open.cottonwood}, Idyllwild {s.now.open.idyllwild}, shared {s.now.open.shared})</span></li>
        <li class:warn={s.now.overdue.all}><strong>{s.now.overdue.all}</strong> overdue</li>
        <li><strong>{s.now.waiting.all}</strong> waiting on someone</li>
        <li class:warn={s.now.uncovered}><strong>{s.now.uncovered}</strong> upcoming absence{s.now.uncovered === 1 ? '' : 's'} still needing coverage</li>
      </ul>
    </section>
    <section class="card">
      <h2>Next week</h2>
      <ul class="plain summary-now">
        <li><strong>{s.ahead.commitments.all}</strong> meetings and events <span class="small muted">(Cottonwood {s.ahead.commitments.cottonwood}, Idyllwild {s.ahead.commitments.idyllwild})</span></li>
        <li><strong>{s.ahead.dueTasks}</strong> tasks due</li>
        {#each s.ahead.specialDays as sd}<li>{formatLongDate(sd.date)}: {sd.title}</li>{/each}
      </ul>
    </section>
  </div>
{/if}
