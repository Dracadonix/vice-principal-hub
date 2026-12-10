<script>
  import { liveQuery } from 'dexie';
  import { db } from '../data/db.js';
  import { campusForDate, DAY_LABELS, VIEW_LABELS } from '../data/campus.js';
  import { addDays, formatTime, formatShortDate, formatLongDate, weekdayKey, toMinutes } from '../data/dates.js';
  import { setDayOverride, clearDayOverride } from '../data/repo.js';
  import { bellStatus, nextTransition } from '../awareness/briefing.js';
  import { daySchedule, SPECIAL_TYPES } from '../data/schedule.js';
  import { live, startLive, computeBriefing, alertPrefs } from '../app/live.svelte.js';
  import AlertItem from './AlertItem.svelte';
  import { app, toast, go } from '../app/state.svelte.js';
  import CampusBadge from '../ui/CampusBadge.svelte';
  import Icon from '../ui/Icon.svelte';
  import WinsJar from '../modules/wins/WinsJar.svelte';
  import { winForToday, isBusyDay } from '../modules/wins/wins.js';
  import EveningCard from '../modules/evening/EveningCard.svelte';
  import { dayTimes, inEvening, greetingFor, workDate, bedtimeSoon } from '../modules/care/daytimes.js';
  import WindDown from '../modules/care/WindDown.svelte';
  import Birthday from '../modules/care/Birthday.svelte';
  import WeatherCard from '../modules/weather/WeatherCard.svelte';
  import { isBirthday } from '../modules/care/looks.js';
  import { weekStart } from '../modules/care/review.js';
  import { GRACE_QUOTES } from './graceQuotes.js';
  import PerspectiveCard from '../modules/perspective/PerspectiveCard.svelte';
  import { nextUp, countdowns } from '../modules/planning/nextup.js';
  import { filterByView } from '../data/campus.js';

  let { pattern, overrides } = $props();

  startLive();
  const profileQ = liveQuery(() => db.meta.get('profile'));

  const todayCampus = $derived(campusForDate(app.today, pattern, overrides));
  const tomorrowCampus = $derived(campusForDate(addDays(app.today, 1), pattern, overrides));
  const todayOverride = $derived(overrides.find((o) => o.date === app.today));
  const isCampus = (c) => c === 'cottonwood' || c === 'idyllwild';

  const result = $derived(computeBriefing(app.today, app.nowMin, app.view || 'both'));
  const briefing = $derived(result.groups);
  const hiddenCount = $derived(Object.values(result.hiddenCount).flat().length);
  let showAllAttention = $state(false);
  const maxAttention = $derived(alertPrefs().maxAttention);

  // Bell schedule: today by default, or preview another weekday.
  const DAYS = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri']];
  const todayKey = $derived(weekdayKey(app.today));
  let pickedDay = $state(null); // null = today
  const shownDay = $derived(pickedDay || todayKey);
  const isToday = $derived(shownDay === todayKey);
  const bellCampus = $derived(
    isToday && isCampus(todayCampus) ? todayCampus
      : isCampus(app.view) ? app.view
      : isCampus(pattern[shownDay]) ? pattern[shownDay] : 'idyllwild'
  );
  // The date of the shown weekday in the current week (for special days).
  const shownDate = $derived.by(() => {
    if (isToday) return app.today;
    const order = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    return addDays(app.today, order.indexOf(shownDay) - order.indexOf(todayKey));
  });
  const shownDay2 = $derived(daySchedule(live.schedules, live.specialDays, bellCampus, shownDate));
  const shownSchedules = $derived(isToday && !isCampus(todayCampus) ? [] : shownDay2.schedules);
  const shownSpecial = $derived(shownDay2.special);
  const transition = $derived(isToday && shownSchedules.length ? nextTransition(shownSchedules, app.nowMin) : null);
  const bells = $derived(shownSchedules.map((sch) => ({ sch, st: isToday ? bellStatus(sch, app.nowMin) : null })));
  // Grade groups are collapsible; open ones are remembered on this device.
  let openGroups = $state(JSON.parse(localStorage.getItem('apa.openBellGroups') || '[]'));
  function toggleGroup(name) {
    openGroups = openGroups.includes(name) ? openGroups.filter((n) => n !== name) : [...openGroups, name];
    localStorage.setItem('apa.openBellGroups', JSON.stringify(openGroups));
  }

  const times = $derived(dayTimes(live.meta));
  const greeting = $derived(greetingFor(app.nowMin, times));
  // After midnight but before her morning, it's still last night's work day.
  const workDay = $derived(workDate(app.today, app.nowMin, times));
  const bedIn = $derived(bedtimeSoon(app.nowMin, times));
  const birthday = $derived(isBirthday(app.today, live.meta.birthday));
  const reviewDue = $derived(weekdayKey(app.today) === 'sun' && !live.meta[`weeklyReview:${weekStart(app.today)}`]);
  const name = $derived($profileQ?.value?.name);

  // End-of-Day Reset: once the day is closed, work tucks away until tomorrow.
  const todayReset = $derived(live.dayResets.find((r) => r.date === workDay));
  const dayClosed = $derived(!!todayReset?.closedAt);
  const tomorrowPriorities = $derived((todayReset?.priorityTaskIds || []).map((id) => live.tasks.find((t) => t.id === id)).filter(Boolean));
  // Evening mode: after the evening hour, work tucks away too.
  const evening = $derived(inEvening(app.nowMin, times));
  const tucked = $derived(dayClosed || evening);
  let peek = $state(false);
  $effect(() => { if (!tucked) peek = false; });

  // Wins jar: on busy or hard days, bring back a past win.
  const busy = $derived(isBusyDay(briefing));
  const rememberWin = $derived(busy ? winForToday(live.wins, app.today) : null);

  // Next up and countdowns (read-only)
  const viewCommitments = $derived(filterByView(app.view || 'both', live.commitments));
  const next = $derived(nextUp({ commitments: viewCommitments, tasks: filterByView(app.view || 'both', live.tasks) }, app.today, app.nowMin));
  const counts = $derived(countdowns(live.commitments, app.today));

  // A different reminder each time the app opens.
  const grace = GRACE_QUOTES[Math.floor(Math.random() * GRACE_QUOTES.length)];

  let showOverride = $state(false);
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
    return `${Math.floor(n / 60)} hr${n % 60 ? ` ${n % 60} min` : ''}`;
  }
  function progress(p) {
    const a = toMinutes(p.start), b = toMinutes(p.end);
    return Math.min(100, Math.max(0, ((app.nowMin - a) / (b - a)) * 100));
  }
  function shortName(n) { return n.replace(/\s*\(Wednesday\)$/, ''); }

  import KeepsakeSlot from '../keepsake/Slot.svelte';
</script>

<aside class="pinned-note" aria-label="A note for you">
  <span class="pinned-heart" aria-hidden="true">♥</span>
  <p class="pinned-text">"Happy Birthday Mom, I love you, Hope this helps"</p>
  <p class="pinned-sign">-Caden</p>
</aside>
<KeepsakeSlot />

<section class="hero" aria-labelledby="hero-h">
  <div class="hero-text">
    <p class="hero-date">{formatLongDate(app.today)}</p>
    <h1 id="hero-h">{greeting}{name ? `, ${name}` : ''}.</h1>
    <p class="hero-sub">Showing {VIEW_LABELS[app.view] || 'Both Campuses'}</p>
    <blockquote class="hero-grace">
      <p>“{grace.text}”</p>
      <cite>{grace.source}</cite>
    </blockquote>
  </div>
  <div class="hero-where">
    <span class="hero-label"><Icon name="pin" size={16} /> Today you're at</span>
    <span class="hero-campus">{DAY_LABELS[todayCampus]}</span>
    {#if todayOverride}<span class="hero-note">One-day change · weekly pattern unchanged</span>{/if}
    <span class="hero-note">Tomorrow: {DAY_LABELS[tomorrowCampus]}</span>
    {#if showOverride}
      <label class="sr-only" for="override">Change today only</label>
      <select id="override" onchange={changeToday} value={todayOverride ? todayOverride.campus : 'pattern'}>
        <option value="pattern">Use my weekly pattern</option>
        <option value="idyllwild">Idyllwild</option>
        <option value="cottonwood">Cottonwood</option>
        <option value="offsite">Off-site / district</option>
        <option value="off">No school day</option>
      </select>
    {:else}
      <button class="hero-btn" onclick={() => (showOverride = true)}>Change today's campus</button>
    {/if}
  </div>
</section>

{#if birthday}<Birthday year={app.today.slice(0, 4)} />{/if}

{#if reviewDue}
  <section class="card review-nudge">
    <p><strong>It's Sunday.</strong> Your week in review is ready when you are.</p>
    <button class="btn" onclick={() => go('review')}>Open weekly review</button>
  </section>
{/if}

{#if bedIn}<WindDown minutes={bedIn} closed={dayClosed} />{/if}

<PerspectiveCard />

{#if (next && !tucked) || counts.length || live.meta.weatherPrefs?.enabled}
  <div class="glance">
    <WeatherCard />
    {#if next && !tucked}
      <section class="card next-up" aria-labelledby="next-h">
        <h2 id="next-h" class="glance-title"><Icon name="clock" size={16} /> Next up</h2>
        <button class="next-main" onclick={() => (next.kind === 'task' ? go('tasks', next.item.id) : go('calendar', next.item.id))}>
          <span class="next-title">{next.title}</span>
          <span class="next-when">
            {#if next.date}{formatShortDate(next.date)}{next.start ? ` · ${formatTime(next.start)}` : ''} · {next.when}
            {:else if next.start}{formatTime(next.start)} · <strong>{next.when}</strong>
            {:else}{next.when}{/if}
          </span>
        </button>
      </section>
    {/if}
    {#if counts.length}
      <section class="card countdowns" aria-labelledby="count-h">
        <h2 id="count-h" class="glance-title"><Icon name="calendar" size={16} /> Counting down</h2>
        <ul>
          {#each counts as c (c.item.id)}
            <li><button class="link" onclick={() => go('calendar', c.item.id)}>{c.title}</button><span class="count-days">{c.text}</span></li>
          {/each}
        </ul>
      </section>
    {/if}
  </div>
{/if}

{#if rememberWin}
  <section class="card win-remember" aria-label="From your wins jar">
    <WinsJar count={live.wins.length} size={56} />
    <div>
      <p class="small muted">Busy day. Here's one from your wins jar, {formatLongDate(rememberWin.date)}:</p>
      <p class="win-text">{rememberWin.text}</p>
    </div>
  </section>
{/if}



{#if tucked}<EveningCard closed={dayClosed} priorities={tomorrowPriorities} />{/if}

{#if tucked}
  <button class="work-toggle" aria-expanded={peek} onclick={() => (peek = !peek)}>
    <span class="check" aria-hidden="true">✓</span> Work stuff, done for today
    <span class="push small">{peek ? 'Tuck away' : 'Show'}</span>
  </button>
{/if}

<div class="tuck" class:tucked={tucked && !peek} inert={tucked && !peek}>
<div class="tuck-inner">
<div class="dash-grid">
  <section class="card briefing" aria-labelledby="brief-h">
    <div class="card-head">
      <h2 id="brief-h" class="with-icon"><Icon name="bell" /> Daily briefing</h2>
      <div class="quick">
        <button class="btn" onclick={() => go('tasks', 'new')}><Icon name="plus" size={16} /> Task</button>
        <button class="btn" onclick={() => go('calendar', 'new')}><Icon name="plus" size={16} /> Commitment</button>
      </div>
    </div>

    {#snippet group(title, icon, key, empty, tone)}
      {@const items = briefing[key]}
      {@const limit = key === 'needsAttention' && !showAllAttention ? maxAttention : 6}
      <div class="brief-group tone-{tone}">
        <h3 class="brief-title"><span class="brief-icon"><Icon name={icon} size={16} /></span>{title}<span class="count">{items.length}</span></h3>
        {#if items.length === 0}
          <p class="empty">{empty}</p>
        {:else}
          <ul class="brief-list">
            {#each items.slice(0, key === 'needsAttention' && showAllAttention ? items.length : limit) as alert (alert.key)}
              <AlertItem {alert} />
            {/each}
          </ul>
          {#if items.length > limit}
            {#if key === 'needsAttention'}<button class="link small" onclick={() => (showAllAttention = true)}>Show all {items.length}</button>
            {:else}<p class="small muted">and {items.length - limit} more</p>{/if}
          {/if}
        {/if}
      </div>
    {/snippet}

    <div class="brief-grid">
      {@render group('Needs attention', 'alert', 'needsAttention', 'Nothing urgent. Nice.', 'attention')}
      {@render group('Coming up today', 'clock', 'comingUp', 'Nothing else scheduled today.', 'today')}
      {@render group('Outstanding follow-ups', 'hourglass', 'followUps', 'Not waiting on anyone.', 'waiting')}
      {@render group('Looking ahead', 'ahead', 'lookingAhead', 'A quiet week ahead.', 'ahead')}
    </div>
    {#if hiddenCount}<p class="small muted hidden-note">{hiddenCount} snoozed or dismissed {hiddenCount === 1 ? 'item is' : 'items are'} hidden. They return if anything about them changes.</p>{/if}
  </section>

  <section class="card bell" aria-labelledby="bell-h">
    <div class="card-head">
      <h2 id="bell-h" class="with-icon"><Icon name="clock" /> Bell schedule</h2>
      <span class="small muted">{isToday ? 'Today' : DAYS.find(([k]) => k === shownDay)?.[1]} · {bellCampus === 'cottonwood' ? 'Cottonwood' : 'Idyllwild'}</span>
    </div>
    {#if isToday && shownSchedules.length}
      <div class="next-transition" aria-live="polite">
        <span class="nt-label">Next transition:</span>
        {#if transition}
          <span class="nt-time">{formatTime(transition.time)}</span>
          <span class="nt-away">in {mins(transition.minutesAway)}</span>
          <ul class="nt-items">
            {#each transition.items as it}<li><strong>{it.group}</strong> · {it.label}</li>{/each}
          </ul>
        {:else}
          <span class="nt-away">No more bells today</span>
        {/if}
      </div>
    {/if}
    <div class="day-chips" role="group" aria-label="Show schedule for">
      {#each DAYS as [k, label]}
        <button class="chip" class:active={shownDay === k} aria-pressed={shownDay === k} onclick={() => { pickedDay = k === todayKey ? null : k; }}>
          {label}{k === todayKey ? ' (today)' : ''}
        </button>
      {/each}
    </div>

    {#each shownSpecial as d (d.id)}
      <p class="special-note"><strong>{SPECIAL_TYPES[d.type] || 'Special day'}</strong>{d.title ? `: ${d.title}` : ''}{d.start ? ` · ${formatTime(d.start)}` : ''}</p>
    {/each}
    {#if isToday && !isCampus(todayCampus)}
      <p class="empty">{todayCampus === 'off' ? 'No school today. Tap a weekday to see its schedule.' : 'Off-site today. Tap a weekday to see its schedule.'}</p>
    {:else if shownDay2.noSchool}
      <p class="empty">No school, so no bells.</p>
    {:else if bells.length === 0}
      <p class="empty">No bell schedule set for this day. You can add one in Settings.</p>
    {:else}
      <ul class="tracks">
        {#each bells as { sch, st } (sch.id)}
          <li>
            <button class="track" aria-expanded={openGroups.includes(shortName(sch.name))} onclick={() => toggleGroup(shortName(sch.name))}>
              <span class="track-name"><span class="chev" class:open={openGroups.includes(shortName(sch.name))}><Icon name="chevron" size={16} /></span>{shortName(sch.name)}</span>
              <span class="track-now">
                {#if !st}{formatTime(sch.periods[0].start)} – {formatTime(sch.periods.at(-1).end)}
                {:else if st.current}<strong>{st.current.name}</strong> · {mins(st.remaining)} left
                {:else if st.beforeSchool}Starts {formatTime(st.next.start)}
                {:else if st.afterSchool}Done for the day
                {:else if st.next}Passing · {st.next.name} at {formatTime(st.next.start)}{/if}
              </span>
            </button>
            {#if st?.current}
              <div class="bar" role="progressbar" aria-label="{st.current.name} progress" aria-valuenow={Math.round(progress(st.current))} aria-valuemin="0" aria-valuemax="100"><span style="width:{progress(st.current)}%"></span></div>
              {#if st.next}<p class="small muted track-next">Next: {st.next.name} at {formatTime(st.next.start)}</p>{/if}
            {/if}
            {#if openGroups.includes(shortName(sch.name))}
              <ol class="periods">
                {#each sch.periods as p}
                  <li class:now={st?.current === p} class:next={!st?.current && st?.next === p} class:past={st && toMinutes(p.end) <= app.nowMin}>
                    <span>{p.name}{#if st?.current === p}<span class="now-tag">Now · {mins(st.remaining)} left</span>{:else if !st?.current && st?.next === p}<span class="next-tag">Next</span>{/if}</span>
                    <span class="ptime">{formatTime(p.start)}–{formatTime(p.end)}</span>
                  </li>
                {/each}
              </ol>
            {/if}
          </li>
        {/each}
      </ul>
      <p class="small muted hint">Tap a grade group to open or close its full schedule.</p>
    {/if}
  </section>

</div>
</div>
</div>

{#if !tucked && app.nowMin >= 840}
  <p class="close-day-prompt"><button class="btn" onclick={() => go('reset')}><Icon name="moon" size={18} /> Done for today? Close your day</button></p>
{/if}
