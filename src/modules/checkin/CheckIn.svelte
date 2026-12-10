<script>
  import { onDestroy } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { saveCheckIn, deleteCheckIn } from '../../data/repo.js';
  import { filterByView } from '../../data/campus.js';
  import { formatLongDate, formatTime } from '../../data/dates.js';
  import { app, toast } from '../../app/state.svelte.js';
  import CampusBadge from '../../ui/CampusBadge.svelte';
  import { BANDS, BAND_ORDER, STEPS, label, cleanLabel } from './steps.js';

  // Age band: remembered between check-ins on this device.
  let bandKey = $state(localStorage.getItem('apa.checkinBand') || 'primary');
  $effect(() => localStorage.setItem('apa.checkinBand', bandKey));
  const B = $derived(BANDS[bandKey]);
  const bandOf = (s) => BANDS[s.band] || BANDS.primary;
  const happenedLabel = (b, ids) => (ids || []).map((id) => label(b.happenedChoices, id)).join(', ');

  const savedQ = liveQuery(() => db.checkIns.orderBy('date').reverse().toArray());
  const saved = $derived(filterByView(app.view || 'both', $savedQ || []).slice(0, 20));

  function fresh() {
    return { happenedTypes: [], happened: '', feelings: [], otherFeelings: [], otherThoughts: '', differently: [], differentlyText: '', resets: [], cooldown: '', adultNotes: '' };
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
    await saveCheckIn({ ...$state.snapshot(c), band: bandKey, date: app.today, time: nowTime(), campus });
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
    <p class="muted">A calm, step-by-step talk for when something went wrong. For every grade, TK through 8th.</p>
  </div>
  {#if step >= 0}<button class="btn" onclick={startOver}>Start over</button>{/if}
</div>

{#if step === -1}
  <section class="card checkin-intro">
    <div class="row wrap" role="radiogroup" aria-label="Grade level">
      {#each BAND_ORDER as k}
        <button class="chip band-chip" role="radio" aria-checked={bandKey === k} class:active={bandKey === k} onclick={() => (bandKey = k)}>{BANDS[k].label}</button>
      {/each}
    </div>
    <p class="kid-big">{B.intro}</p>
    <p class="muted small">For the adult ({B.label}, {B.ages}): {B.adultTip} Please don't type names. If the student shares anything about being hurt or unsafe at home, stop and follow your school's reporting procedures.</p>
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
      <h2 id="step-h" class="kid-q">{B.q.calm}</h2>
      <p class="kid-sub">{B.q.calmSub}</p>
      <div class="kid-grid">
        {#each B.cooldowns as cd}
          <button class="kid-choice" class:on={c.cooldown === cd.id} aria-pressed={c.cooldown === cd.id} onclick={() => (c.cooldown = c.cooldown === cd.id ? '' : cd.id)}>
            <span class="kid-emoji" aria-hidden="true">{cd.emoji}</span>{cd.title}
          </button>
        {/each}
      </div>
      {#if c.cooldown && B.cooldowns.find((x) => x.id === c.cooldown)}<p class="kid-how">{B.cooldowns.find((x) => x.id === c.cooldown).how}</p>{/if}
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
      <h2 id="step-h" class="kid-q">{B.q.happened}</h2>
      <p class="kid-sub">{B.q.happenedSub}</p>
      <div class="kid-grid">
        {#each B.happenedChoices as [id, e, l]}
          <button class="kid-choice" class:on={c.happenedTypes.includes(id)} aria-pressed={c.happenedTypes.includes(id)} onclick={() => (c.happenedTypes = toggle(c.happenedTypes, id))}><span class="kid-emoji" aria-hidden="true">{e}</span>{l}</button>
        {/each}
      </div>
      <label class="sr-only" for="ci-happened">What happened</label>
      <textarea id="ci-happened" rows={B.textAnswers ? 5 : 2} bind:value={c.happened} placeholder={B.textAnswers ? 'In your own words…' : 'Adult can jot a few words (optional)'}></textarea>
    {:else if step === 2}
      <h2 id="step-h" class="kid-q">{B.q.feel}</h2>
      <p class="kid-sub">{B.q.feelSub}</p>
      <div class="kid-grid" class:big-faces={bandKey === 'tk'}>
        {#each B.feelings as [id, e, l]}
          <button class="kid-choice" class:on={c.feelings.includes(id)} aria-pressed={c.feelings.includes(id)} onclick={() => (c.feelings = toggle(c.feelings, id))}><span class="kid-emoji" aria-hidden="true">{e}</span>{l}</button>
        {/each}
      </div>
    {:else if step === 3}
      <h2 id="step-h" class="kid-q">{B.q.other}</h2>
      <p class="kid-sub">{B.q.otherSub}</p>
      <div class="kid-grid" class:big-faces={bandKey === 'tk'}>
        {#each B.otherFeelings as [id, e, l]}
          <button class="kid-choice" class:on={c.otherFeelings.includes(id)} aria-pressed={c.otherFeelings.includes(id)} onclick={() => (c.otherFeelings = toggle(c.otherFeelings, id))}><span class="kid-emoji" aria-hidden="true">{e}</span>{l}</button>
        {/each}
      </div>
      {#if B.textAnswers}<label>Anything else about how they felt? (optional)<textarea rows="2" bind:value={c.otherThoughts}></textarea></label>{/if}
    {:else if step === 4}
      <h2 id="step-h" class="kid-q">{B.q.next}</h2>
      <div class="kid-list">
        {#each B.differently as [id, l]}
          <button class="kid-choice wide" class:on={c.differently.includes(id)} aria-pressed={c.differently.includes(id)} onclick={() => (c.differently = toggle(c.differently, id))}>{l}</button>
        {/each}
      </div>
      {#if B.textAnswers}<label>{bandKey === 'ms' ? 'Your own plan' : 'My own idea'} (optional)<textarea rows="2" bind:value={c.differentlyText}></textarea></label>{/if}
    {:else if step === 5}
      <h2 id="step-h" class="kid-q">{B.q.reset}</h2>
      <div class="kid-grid">
        {#each B.resets as [id, e, l]}
          <button class="kid-choice" class:on={c.resets.includes(id)} aria-pressed={c.resets.includes(id)} onclick={() => (c.resets = toggle(c.resets, id))}><span class="kid-emoji" aria-hidden="true">{e}</span>{l}</button>
        {/each}
      </div>
      <p class="kid-sub kid-cheer">{B.q.cheer}</p>
    {:else}
      <h2 id="step-h">Adult summary</h2>
      <dl class="summary">
        <dt>Grade level</dt><dd>{B.label}</dd>
        <dt>Calm-down</dt><dd>{B.cooldowns.find((x) => x.id === c.cooldown)?.title || 'Skipped'}</dd>
        <dt>What happened</dt><dd>{[happenedLabel(B, c.happenedTypes), c.happened].filter(Boolean).join(': ') || '—'}</dd>
        <dt>Student felt</dt><dd>{c.feelings.map((f) => label(B.feelings, f)).join(', ') || '—'}</dd>
        <dt>{bandKey === 'ms' ? 'Effect on others' : 'Other person may have felt'}</dt><dd>{[c.otherFeelings.map((f) => label(B.otherFeelings, f)).join(', '), c.otherThoughts].filter(Boolean).join('. ') || '—'}</dd>
        <dt>Next time</dt><dd>{[...c.differently.map((d) => cleanLabel(label(B.differently, d))), c.differentlyText].filter(Boolean).join('; ') || '—'}</dd>
        <dt>Reset plan</dt><dd>{c.resets.map((r) => label(B.resets, r)).join(', ') || '—'}</dd>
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
          <div class="row wrap"><strong>{formatLongDate(s.date)}{s.time ? ` · ${formatTime(s.time)}` : ''}</strong><span class="small muted">{bandOf(s).label}</span><CampusBadge campus={s.campus} /><button class="link push" onclick={() => remove(s.id)}>Delete</button></div>
          <p>{[happenedLabel(bandOf(s), s.happenedTypes), s.happened].filter(Boolean).join(': ') || 'No description'}</p>
          <p class="muted">Felt: {s.feelings.map((f) => label(bandOf(s).feelings, f)).join(', ') || '—'} · Reset: {s.resets.map((r) => label(bandOf(s).resets, r)).join(', ') || '—'}</p>
        </li>
      {/each}
    </ul>
  {/if}
</section>
