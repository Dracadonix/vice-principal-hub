<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { setMeta } from '../../data/repo.js';
  import { live, startLive } from '../../app/live.svelte.js';
  import { app, toast } from '../../app/state.svelte.js';
  import { formatShortDate, formatTime } from '../../data/dates.js';
  import { weekReview, weekStart, QUESTIONS } from './review.js';
  startLive();

  const checkInsQ = liveQuery(() => db.checkIns.toArray());
  const r = $derived(weekReview({ tasks: live.tasks, wins: live.wins, commitments: live.commitments, checkIns: $checkInsQ || [] }, app.today, { holidays: live.meta.holidayPrefs?.enabled !== false }));
  const key = $derived(`weeklyReview:${weekStart(app.today)}`);
  let answers = $state(null);
  $effect(() => { if (answers === null && live.meta) answers = { wentWell: '', nextWeek: '', ...(live.meta[key] || {}) }; });

  async function save() {
    await setMeta(key, { ...$state.snapshot(answers), savedAt: new Date().toISOString() });
    toast('Saved your weekly review.');
  }
</script>

<h1>Weekly review</h1>
<p class="muted">{formatShortDate(r.from)} to today, and the week ahead. Five quiet minutes, best on a Sunday.</p>

<div class="dash-grid review">
  <section class="card">
    <h2>Looking back</h2>
    <p><strong>{r.done.length}</strong> {r.done.length === 1 ? 'task' : 'tasks'} done · <strong>{r.wins.length}</strong> {r.wins.length === 1 ? 'win' : 'wins'} in the jar · <strong>{r.checkIns}</strong> {r.checkIns === 1 ? 'check-in' : 'check-ins'} with kids</p>
    {#if r.done.length}<ul class="small">{#each r.done.slice(0, 6) as t (t.id)}<li>{t.title}</li>{/each}{#if r.done.length > 6}<li>and {r.done.length - 6} more</li>{/if}</ul>{/if}
    {#if r.wins.length}<p class="small muted">Wins:</p><ul class="small">{#each r.wins.slice(0, 5) as w (w.id)}<li>{w.text}</li>{/each}</ul>{/if}
  </section>
  <section class="card">
    <h2>Looking ahead</h2>
    {#if !r.ahead.length && !r.holidays.length && !r.openTasks.length}<p class="muted">A quiet week on the calendar.</p>{/if}
    {#if r.holidays.length}<ul class="small">{#each r.holidays as h}<li>{formatShortDate(h.date)}: {h.name}</li>{/each}</ul>{/if}
    {#if r.ahead.length}<ul class="small">{#each r.ahead.slice(0, 10) as c (c.id)}<li>{formatShortDate(c.date)}{c.start ? `, ${formatTime(c.start)}` : ''}: {c.title}</li>{/each}</ul>{/if}
    {#if r.openTasks.length}<p class="small muted">Due this week:</p><ul class="small">{#each r.openTasks as t (t.id)}<li>{formatShortDate(t.dueDate)}: {t.title}</li>{/each}</ul>{/if}
  </section>
</div>

{#if answers}
  <section class="card form">
    <h2>Two questions (optional)</h2>
    {#each QUESTIONS as [k, q]}<label>{q}<textarea rows="2" bind:value={answers[k]}></textarea></label>{/each}
    <div class="row"><button class="btn primary" onclick={save}>Save</button></div>
  </section>
{/if}
