<script>
  import { liveQuery } from 'dexie';
  import { db } from '../data/db.js';
  import { campusForDate, DAY_LABELS, VIEW_LABELS } from '../data/campus.js';
  import { addDays, formatTime, formatShortDate, weekdayKey } from '../data/dates.js';
  import { setDayOverride, clearDayOverride, getMeta } from '../data/repo.js';
  import { buildBriefing, bellStatus, schedulesFor } from '../awareness/briefing.js';
  import { app, toast, go } from '../app/state.svelte.js';
  import CampusBadge from '../ui/CampusBadge.svelte';
  import PerspectiveCard from '../modules/perspective/PerspectiveCard.svelte';

  let { pattern, overrides } = $props();

  const tasksQ = liveQuery(() => db.tasks.toArray());
  const commitmentsQ = liveQuery(() => db.commitments.toArray());
  const schedulesQ = liveQuery(() => db.bellSchedules.toArray());
  const profileQ = liveQuery(() => db.meta.get('profile'));

  const todayCampus = $derived(campusForDate(app.today, pattern, overrides));
  const tomorrowCampus = $derived(campusForDate(addDays(app.today, 1), pattern, overrides));
  const todayOverride = $derived(overrides.find((o) => o.date === app.today));

  const briefing = $derived(buildBriefing({
    today: app.today,
    nowMin: app.nowMin,
    view: app.view || 'both',
    tasks: $tasksQ || [],
    commitments: $commitmentsQ || [],
    pattern,
    overrides,
  }));

  const todaysSchedules = $derived(schedulesFor($schedulesQ || [], todayCampus, weekdayKey(app.today)));
  const bells = $derived(todaysSchedules.map((sch) => ({ sch, st: bellStatus(sch, app.nowMin) })));
  let openSchedule = $state(null);

  const greeting = $derived(app.nowMin < 720 ? 'Good morning' : app.nowMin < 1020 ? 'Good afternoon' : 'Good evening');
  const name = $derived($profileQ?.value?.name);

  let showOverride = $state(false);
  let showFullDay = $state(false);

  async function changeToday(e) {
    const v = e.target.value;
    if (v === 'pattern') {
      await clearDayOverride(app.today);
      toast('Back to your weekly pattern for today.');
    } else {
      await setDayOverride(app.today, v);
      toast(`Today is set to ${DAY_LABELS[v]}. Your weekly pattern is unchanged.`);
    }
    showOverride = false;
  }

  function mins(n) {
    if (n == null) return '';
    if (n < 60) return `${n} min`;
    return `${Math.floor(n / 60)} hr ${n % 60 ? `${n % 60} min` : ''}`.trim();
  }

  function openRecord(item) {
    if (!item.record) return;
    if ('status' in item.record) go('tasks', item.record.id);
    else go('calendar', item.record.id);
  }
</script>

<section class="greeting">
  <h1>{greeting}{name ? `, ${name}` : ''}.</h1>
  <p class="muted">Showing {VIEW_LABELS[app.view] || 'Both Campuses'}.</p>
</section>

<div class="dash-grid">
  <section class="card where" aria-labelledby="where-h">
    <h2 id="where-h">Where you are today</h2>
    <p class="where-campus campus-text-{todayCampus}">{DAY_LABELS[todayCampus]}</p>
    {#if todayOverride}<p class="small muted">One-day change for today. Your weekly pattern is unchanged.</p>{/if}
    <p class="small">Tomorrow: <strong>{DAY_LABELS[tomorrowCampus]}</strong></p>
    {#if showOverride}
      <label class="small" for="override">Change today only</label>
      <select id="override" onchange={changeToday} value={todayOverride ? todayOverride.campus : 'pattern'}>
        <option value="pattern">Use my weekly pattern</option>
        <option value="idyllwild">Idyllwild</option>
        <option value="cottonwood">Cottonwood</option>
        <option value="offsite">Off-site / district</option>
        <option value="off">No school day</option>
      </select>
    {:else}
      <button class="link" onclick={() => (showOverride = true)}>Change today's campus</button>
    {/if}
  </section>

  <section class="card bell" aria-labelledby="bell-h">
    <h2 id="bell-h">Bell schedule</h2>
    {#if todayCampus === 'off'}
      <p class="muted">No school today.</p>
    {:else if bells.length === 0}
      <p class="muted">No bell schedule set for {formatShortDate(app.today).split(',')[0]} at {DAY_LABELS[todayCampus]}. You can add one in Settings.</p>
    {:else}
      <ul class="tracks">
        {#each bells as { sch, st } (sch.id)}
          <li>
            <button class="track" aria-expanded={openSchedule === sch.id} onclick={() => (openSchedule = openSchedule === sch.id ? null : sch.id)}>
              <span class="track-name">{sch.name}</span>
              <span class="track-now">
                {#if st.current}<strong>{st.current.name}</strong> · {mins(st.remaining)} left
                {:else if st.beforeSchool}Starts {formatTime(st.next.start)}
                {:else if st.afterSchool}Day is done
                {:else if st.next}Passing · {st.next.name} at {formatTime(st.next.start)}{/if}
              </span>
            </button>
            {#if st.current && st.next}<p class="small muted track-next">Next: {st.next.name} at {formatTime(st.next.start)}</p>{/if}
            {#if openSchedule === sch.id}
              <ol class="periods">
                {#each sch.periods as p}
                  <li class:now={st.current === p}><span>{p.name}</span><span class="muted">{formatTime(p.start)}–{formatTime(p.end)}</span></li>
                {/each}
              </ol>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="card briefing span-2" aria-labelledby="brief-h">
    <div class="card-head">
      <h2 id="brief-h">Daily briefing</h2>
      <div class="quick">
        <button class="btn" onclick={() => go('tasks', 'new')}>+ Task</button>
        <button class="btn" onclick={() => go('calendar', 'new')}>+ Commitment</button>
      </div>
    </div>

    {#snippet group(title, items, empty, tone)}
      <div class="brief-group">
        <h3 class="brief-title tone-{tone}">{title} <span class="count">{items.length}</span></h3>
        {#if items.length === 0}
          <p class="small muted">{empty}</p>
        {:else}
          <ul class="brief-list">
            {#each items.slice(0, 6) as item (item.key)}
              <li>
                <button class="brief-item" onclick={() => openRecord(item)} disabled={!item.record}>
                  <span class="brief-text">
                    {item.text}
                    {#if item.record?.start}<span class="muted"> · {formatTime(item.record.start)}</span>{/if}
                    {#if item.date && item.date !== app.today}<span class="muted"> · {formatShortDate(item.date)}</span>{/if}
                    {#if item.due}<span class="pill">follow up now</span>{/if}
                  </span>
                  {#if item.record?.campus}<CampusBadge campus={item.record.campus} />{/if}
                </button>
              </li>
            {/each}
          </ul>
          {#if items.length > 6}<p class="small muted">and {items.length - 6} more</p>{/if}
        {/if}
      </div>
    {/snippet}

    <div class="brief-grid">
      {@render group('Needs attention', briefing.needsAttention, 'Nothing urgent. Nice.', 'attention')}
      {@render group('Coming up today', briefing.comingUp, 'Nothing else scheduled today.', 'today')}
      {@render group('Waiting on someone', briefing.followUps, 'Not waiting on anyone.', 'waiting')}
      {@render group('Looking ahead', briefing.lookingAhead, 'A quiet week ahead.', 'ahead')}
    </div>
  </section>

  <div class="span-2">
    <PerspectiveCard />
  </div>
</div>
