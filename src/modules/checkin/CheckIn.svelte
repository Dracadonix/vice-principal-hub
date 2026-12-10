<script>
  import { onDestroy } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { saveCheckIn, deleteCheckIn } from '../../data/repo.js';
  import { filterByView } from '../../data/campus.js';
  import { formatLongDate, formatTime } from '../../data/dates.js';
  import { app, toast } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import { COOLDOWNS, FEELINGS, OTHER_FEELINGS, DIFFERENTLY, RESETS, STEPS, label } from './steps.js';

  const savedQ = liveQuery(() => db.checkIns.orderBy('date').reverse().toArray());
  const saved = $derived(filterByView(app.view || 'both', $savedQ || []).slice(0, 20));

  function fresh() {
    return { happened: '', feelings: [], otherFeelings: [], otherThoughts: '', differently: [], differentlyText: '', resets: [], cooldown: '', adultNotes: '' };
  }
  let c = $state(fresh());
  let step = $state(-1); // -1 = intro
  let showSaved = $state(false);

  // Timer
  let timerTotal = $state(0);
  let timerLeft = $state(0);
  let timerId = null;
  function startTimer(min) {
    stopTimer();
    timerTotal = timerLeft = min * 60;
    timerId = setInterval(() => { timerLeft -= 1; if (timerLeft <= 0) { stopTimer(); timerLeft = 0; } }, 1000);
  }
  function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }
  onDestroy(stopTimer);
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const toggle = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  function startOver() { c = fresh(); step = -1; stopTimer(); timerTotal = timerLeft = 0; }

  function nowTime() { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
  async function save() {
    const campus = app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'shared';
    await saveCheckIn({ ...$state.snapshot(c), date: app.today, time: nowTime(), campus });
    toast('Check-in summary saved (no names).');
    startOver();
  }
  async function remove(id) {
    if (!confirm('Delete this check-in summary?')) return;
    await deleteCheckIn(id);
    toast('Deleted.');
  }
</script>

<div class="page-head">
  <div>
    <h1>Restorative Check-In</h1>
    <p class="muted">A calm, step-by-step talk for when something went wrong. Made for kids about 7 to 9.</p>
  </div>
  {#if step >= 0}<button class="btn" onclick={startOver}>Start over</button>{/if}
</div>

{#if step === -1}
  <section class="card checkin-intro">
    <p class="kid-big">Hi friend. Something happened, and that's okay. Let's figure it out together.</p>
    <p class="muted small">For the adult: there are no wrong answers here. Let the student point and choose, and type for them if that helps. Please don't type names. If the student shares anything about being hurt or unsafe at home, stop and follow your school's reporting procedures.</p>
    <div class="row wrap">
      <button class="btn primary big" onclick={() => (step = 0)}>Let's start</button>
      <button class="btn" onclick={() => (step = 1)}>Skip the calm-down</button>
    </div>
  </section>
{:else}
  <nav class="steps" aria-label="Check-in steps">
    {#each STEPS as s, i}
      <button class:on={i === step} class:done={i < step} aria-current={i === step ? 'step' : undefined} onclick={() => (step = i)}>{i + 1}<span>{s}</span></button>
    {/each}
  </nav>

  <section class="card kid-card" aria-labelledby="step-h">
    {#if step === 0}
      <h2 id="step-h" class="kid-q">Let's calm our bodies first.</h2>
      <p class="kid-sub">Pick one to try.</p>
      <div class="kid-grid">
        {#each COOLDOWNS as cd}
          <button class="kid-choice" class:on={c.cooldown === cd.id} aria-pressed={c.cooldown === cd.id} onclick={() => (c.cooldown = c.cooldown === cd.id ? '' : cd.id)}>
            <span class="kid-emoji" aria-hidden="true">{cd.emoji}</span>{cd.title}
          </button>
        {/each}
      </div>
      {#if c.cooldown}<p class="kid-how">{COOLDOWNS.find((x) => x.id === c.cooldown).how}</p>{/if}
      <div class="timer">
        <span class="small muted">Timer:</span>
        {#each [1, 2, 3, 5] as m}<button class="chip" onclick={() => startTimer(m)}>{m} min</button>{/each}
        {#if timerTotal}
          <span class="timer-face" role="timer" aria-live="off">{timerLeft ? mmss(timerLeft) : 'Time!'}</span>
          <span class="timer-bar"><span style="width: {100 - (timerLeft / timerTotal) * 100}%"></span></span>
          {#if timerLeft}<button class="link" onclick={() => { stopTimer(); timerTotal = 0; }}>Stop</button>{/if}
        {/if}
      </div>
    {:else if step === 1}
      <h2 id="step-h" class="kid-q">What happened?</h2>
      <p class="kid-sub">Tell it like a story: first, then, last.</p>
      <label class="sr-only" for="ci-happened">What happened</label>
      <textarea id="ci-happened" rows="5" bind:value={c.happened} placeholder="First... then... last..."></textarea>
    {:else if step === 2}
      <h2 id="step-h" class="kid-q">How were you feeling?</h2>
      <p class="kid-sub">You can pick more than one.</p>
      <div class="kid-grid">
        {#each FEELINGS as [id, e, l]}
          <button class="kid-choice" class:on={c.feelings.includes(id)} aria-pressed={c.feelings.includes(id)} onclick={() => (c.feelings = toggle(c.feelings, id))}><span class="kid-emoji" aria-hidden="true">{e}</span>{l}</button>
        {/each}
      </div>
    {:else if step === 3}
      <h2 id="step-h" class="kid-q">How might the other person have felt?</h2>
      <p class="kid-sub">Imagine you are in their shoes.</p>
      <div class="kid-grid">
        {#each OTHER_FEELINGS as [id, e, l]}
          <button class="kid-choice" class:on={c.otherFeelings.includes(id)} aria-pressed={c.otherFeelings.includes(id)} onclick={() => (c.otherFeelings = toggle(c.otherFeelings, id))}><span class="kid-emoji" aria-hidden="true">{e}</span>{l}</button>
        {/each}
      </div>
      <label>Anything else about how they felt? (optional)<textarea rows="2" bind:value={c.otherThoughts}></textarea></label>
    {:else if step === 4}
      <h2 id="step-h" class="kid-q">What could we do differently next time?</h2>
      <div class="kid-list">
        {#each DIFFERENTLY as [id, l]}
          <button class="kid-choice wide" class:on={c.differently.includes(id)} aria-pressed={c.differently.includes(id)} onclick={() => (c.differently = toggle(c.differently, id))}>{l}</button>
        {/each}
      </div>
      <label>My own idea (optional)<textarea rows="2" bind:value={c.differentlyText}></textarea></label>
    {:else if step === 5}
      <h2 id="step-h" class="kid-q">What would help you reset?</h2>
      <div class="kid-grid">
        {#each RESETS as [id, e, l]}
          <button class="kid-choice" class:on={c.resets.includes(id)} aria-pressed={c.resets.includes(id)} onclick={() => (c.resets = toggle(c.resets, id))}><span class="kid-emoji" aria-hidden="true">{e}</span>{l}</button>
        {/each}
      </div>
      <p class="kid-sub kid-cheer">Thank you for talking with me. Everybody makes mistakes. What matters is what we do next. ⭐</p>
    {:else}
      <h2 id="step-h">Adult summary</h2>
      <dl class="summary">
        <dt>Calm-down</dt><dd>{c.cooldown ? COOLDOWNS.find((x) => x.id === c.cooldown).title : 'Skipped'}</dd>
        <dt>What happened</dt><dd>{c.happened || '—'}</dd>
        <dt>Student felt</dt><dd>{c.feelings.map((f) => label(FEELINGS, f)).join(', ') || '—'}</dd>
        <dt>Other person may have felt</dt><dd>{[c.otherFeelings.map((f) => label(OTHER_FEELINGS, f)).join(', '), c.otherThoughts].filter(Boolean).join('. ') || '—'}</dd>
        <dt>Next time</dt><dd>{[...c.differently.map((d) => label(DIFFERENTLY, d)), c.differentlyText].filter(Boolean).join('; ') || '—'}</dd>
        <dt>Reset plan</dt><dd>{c.resets.map((r) => label(RESETS, r)).join(', ') || '—'}</dd>
      </dl>
      <label>Adult notes (optional, no names)<textarea rows="2" bind:value={c.adultNotes}></textarea></label>
      <p class="small muted">Saving is optional. Summaries stay on this device only. Please don't use them as discipline records.</p>
      <div class="row wrap">
        <button class="btn primary" onclick={save}>Save summary</button>
        <button class="btn" onclick={startOver}>Finish without saving</button>
      </div>
    {/if}

    {#if step < STEPS.length - 1}
      <div class="row kid-nav">
        {#if step > 0}<button class="btn" onclick={() => (step -= 1)}>Back</button>{/if}
        <button class="btn primary big push" onclick={() => (step += 1)}>Next</button>
      </div>
    {/if}
  </section>
{/if}

<section class="saved-checkins">
  <button class="link" aria-expanded={showSaved} onclick={() => (showSaved = !showSaved)}>{showSaved ? 'Hide' : 'Show'} saved summaries ({saved.length})</button>
  {#if showSaved}
    {#if saved.length === 0}<p class="small muted">None saved.</p>{/if}
    <ul class="plain">
      {#each saved as s (s.id)}
        <li class="card small">
          <div class="row wrap"><strong>{formatLongDate(s.date)}{s.time ? ` · ${formatTime(s.time)}` : ''}</strong><CampusBadge campus={s.campus} /><button class="link push" onclick={() => remove(s.id)}>Delete</button></div>
          <p>{s.happened || 'No description'}</p>
          <p class="muted">Felt: {s.feelings.map((f) => label(FEELINGS, f)).join(', ') || '—'} · Reset: {s.resets.map((r) => label(RESETS, r)).join(', ') || '—'}</p>
        </li>
      {/each}
    </ul>
  {/if}
</section>
