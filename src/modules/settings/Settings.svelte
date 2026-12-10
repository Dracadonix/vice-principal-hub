<script>
  import { live } from '../../app/live.svelte.js';
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { setMeta, clearDayOverride, saveBellSchedule } from '../../data/repo.js';
  import { DAY_LABELS } from '../../data/campus.js';
  import { formatLongDate } from '../../data/dates.js';
  import { app, toast } from '../../app/state.svelte.js';
  import { newId } from '../../data/repo.js';
  import Backup from './Backup.svelte';
  import { dayTimes, halfHours } from '../care/daytimes.js';
  import { PALETTES } from '../care/looks.js';
  import { findCity, roundCoord, defaultUnit } from '../weather/weather.js';
  const wx = $derived({ enabled: false, unit: defaultUnit(), place: null, ...(live.meta.weatherPrefs || {}) });
  let city = $state('');
  let wxError = $state('');
  async function setWx(patch) { await setMeta('weatherPrefs', { ...wx, ...patch }); }
  async function useCity(e) {
    e.preventDefault(); wxError = '';
    try { const place = await findCity(city.trim()); await setWx({ place }); toast(`Weather for ${place.name}.`); city = ''; }
    catch (err) { wxError = err.message; }
  }
  function useHere() {
    wxError = '';
    if (!navigator.geolocation) { wxError = 'This device cannot share its location.'; return; }
    navigator.geolocation.getCurrentPosition(
      async (pos) => { await setWx({ place: { lat: roundCoord(pos.coords.latitude), lon: roundCoord(pos.coords.longitude), name: 'Near you' } }); toast('Weather for your area.'); },
      () => { wxError = 'Location was not shared. You can type a town instead.'; },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600000 },
    );
  }
  const looks = $derived({ palette: 'campus', hemisphere: 'north', ...(live.meta.looks || {}) });
  async function setLooks(patch) { await setMeta('looks', { ...looks, ...patch }); }
  const bday = $derived(live.meta.birthday || { month: 0, day: 0 });
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  async function setBirthday(patch) {
    const next = { ...bday, ...patch };
    await setMeta('birthday', next.month && next.day ? next : { month: next.month || 0, day: next.day || 0 });
    toast(next.month && next.day ? 'Birthday saved.' : 'Birthday cleared.');
  }
  const times = $derived(dayTimes(live.meta));
  async function setTimes(patch) {
    await setMeta('dayTimes', { ...times, ...patch });
    toast('Your day times are saved.');
  }
  import { DEFAULT_MINDFUL_PREFS, nudgePrefs } from '../mindful/mindful.js';
  import { DEFAULT_ALERT_PREFS } from '../../awareness/engine.js';
  import { clearAlertResponses } from '../../data/repo.js';

  let { pattern, overrides } = $props();

  const DAYS = [['mon', 'Monday'], ['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday'], ['fri', 'Friday'], ['sat', 'Saturday'], ['sun', 'Sunday']];
  const profileQ = liveQuery(() => db.meta.get('profile'));
  const schedulesQ = liveQuery(() => db.bellSchedules.toArray());

  const mindfulQ = liveQuery(() => db.meta.get('mindfulPrefs'));
  const mindful = $derived(nudgePrefs($mindfulQ?.value || {}));
  async function setMindful(patch) {
    await setMeta('mindfulPrefs', { ...mindful, ...patch });
    toast('Nudges updated.');
  }
  const HOURS = Array.from({ length: 15 }, (_, i) => i + 6);
  const hourLabel = (h) => `${((h + 11) % 12) + 1}:00 ${h >= 12 ? 'PM' : 'AM'}`;

  const alertQ = liveQuery(() => db.meta.get('alertPrefs'));
  const ap = $derived({ ...DEFAULT_ALERT_PREFS, ...($alertQ?.value || {}), categories: { ...DEFAULT_ALERT_PREFS.categories, ...($alertQ?.value?.categories || {}) } });
  async function setAlert(patch) {
    await setMeta('alertPrefs', { ...ap, ...patch });
    toast('Briefing settings saved.');
  }
  const CATS = [['tasks', 'Tasks and priorities'], ['commitments', 'Meetings, events, overlaps and travel time'], ['schedule', 'Campus changes and special days'], ['followups', 'Follow-ups and lingering tasks'], ['backup', 'Backup reminders']];
  const NUMS = [
    ['commitmentLeadMin', '"Starts soon" warning (minutes before)', [10, 15, 30, 45, 60]],
    ['snoozeMinutes', 'Default snooze (minutes)', [15, 30, 60, 120, 240]],
    ['eventLookaheadDays', 'Look ahead (days)', [3, 5, 7, 14]],
    ['lingerDays', 'Flag open tasks with no date after (days)', [7, 14, 21, 30]],
    ['travelMinutes', 'Drive between campuses (minutes)', [30, 45, 60, 75, 90]],
    ['backupDays', 'Backup reminder after (days)', [7, 14, 30]],
    ['maxAttention', 'Needs attention shows at most', [3, 5, 8, 10]],
  ];

  let name = $state('');
  let nameLoaded = false;
  $effect(() => { if (!nameLoaded && $profileQ !== undefined) { name = $profileQ?.value?.name || ''; nameLoaded = true; } });

  async function saveName(e) {
    e.preventDefault();
    await setMeta('profile', { name: name.trim() });
    toast('Name saved.');
  }

  async function setPatternDay(day, value) {
    await setMeta('weeklyPattern', { ...pattern, [day]: value });
    toast('Weekly pattern saved.');
  }

  const upcomingOverrides = $derived(overrides.filter((o) => o.date >= app.today).sort((a, b) => a.date.localeCompare(b.date)));

  let newOverrideDate = $state('');
  let newOverrideCampus = $state('cottonwood');
  async function addOverride(e) {
    e.preventDefault();
    if (!newOverrideDate) return;
    await db.dayOverrides.put({ date: newOverrideDate, campus: newOverrideCampus, note: '', updatedAt: new Date().toISOString() });
    toast(`${formatLongDate(newOverrideDate)} set to ${DAY_LABELS[newOverrideCampus]}.`);
    newOverrideDate = '';
  }

  // Bell schedule editor
  let editingSchedule = $state(null);
  let scheduleError = $state('');
  function editSchedule(s) { editingSchedule = $state.snapshot(s); scheduleError = ''; }
  const WEEKDAYS = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri']];
  function newSchedule(campus) {
    editingSchedule = { id: newId(), campus, name: '', weekdays: ['wed'], order: 10, periods: [{ name: '', start: '', end: '' }] };
    scheduleError = '';
  }
  function toggleDay(d) {
    const w = editingSchedule.weekdays || [];
    editingSchedule.weekdays = w.includes(d) ? w.filter((x) => x !== d) : [...w, d];
  }
  async function deleteSchedule() {
    if (!confirm(`Delete the "${editingSchedule.name}" schedule?`)) return;
    await db.bellSchedules.delete(editingSchedule.id);
    toast('Schedule deleted.');
    editingSchedule = null;
  }
  function addPeriod() { editingSchedule.periods = [...editingSchedule.periods, { name: '', start: '', end: '' }]; }
  function removePeriod(i) { editingSchedule.periods = editingSchedule.periods.filter((_, j) => j !== i); }
  async function saveSchedule(e) {
    e.preventDefault();
    try {
      const s = $state.snapshot(editingSchedule);
      if (!s.name.trim()) throw new Error('Please name the schedule, for example "Grades 1–2" or "Wednesday".');
      if (!s.weekdays?.length) throw new Error('Choose at least one day this schedule applies to.');
      await saveBellSchedule(s);
      toast('Bell schedule saved.');
      editingSchedule = null;
    } catch (err) { scheduleError = err.message; }
  }
</script>

<h1>Settings</h1>

<section class="card">
  <h2>Your name</h2>
  <form class="row" onsubmit={saveName}>
    <label class="grow"><span class="sr-only">Name for greeting</span><input bind:value={name} placeholder="Used in the dashboard greeting" /></label>
    <button class="btn">Save</button>
  </form>
</section>

<section class="card">
  <h2>Weekly campus pattern</h2>
  <p class="small muted">Where you normally are each day. One-day changes never alter this.</p>
  <div class="pattern">
    {#each DAYS as [key, label]}
      <label>{label}
        <select value={pattern[key]} onchange={(e) => setPatternDay(key, e.target.value)}>
          <option value="idyllwild">Idyllwild</option>
          <option value="cottonwood">Cottonwood</option>
          <option value="offsite">Off-site / district</option>
          <option value="off">No school day</option>
        </select>
      </label>
    {/each}
  </div>

  <h3>One-day changes</h3>
  <form class="row wrap" onsubmit={addOverride}>
    <label>Date<input type="date" bind:value={newOverrideDate} required /></label>
    <label>Campus
      <select bind:value={newOverrideCampus}>
        <option value="idyllwild">Idyllwild</option>
        <option value="cottonwood">Cottonwood</option>
        <option value="offsite">Off-site / district</option>
        <option value="off">No school day</option>
      </select>
    </label>
    <button class="btn">Add change</button>
  </form>
  {#if upcomingOverrides.length}
    <ul class="plain">
      {#each upcomingOverrides as o (o.date)}
        <li class="row"><span>{formatLongDate(o.date)}: <strong>{DAY_LABELS[o.campus]}</strong></span>
          <button class="link" onclick={async () => { await clearDayOverride(o.date); toast('Change removed.'); }}>Remove</button></li>
      {/each}
    </ul>
  {:else}
    <p class="small muted">No upcoming one-day changes.</p>
  {/if}
</section>

<section class="card">
  <h2>Bell schedules</h2>
  <p class="small muted">A schedule applies to the days you tick. Several schedules can run on the same day (for example, different grade levels).</p>
  {#each [['idyllwild', 'Idyllwild'], ['cottonwood', 'Cottonwood']] as [campus, label]}
    <h3>{label}</h3>
    {#each ($schedulesQ || []).filter((s) => s.campus === campus).sort((a, b) => (a.order ?? 99) - (b.order ?? 99)) as s (s.id)}
      <div class="row schedule-row">
        <span><strong>{s.name}</strong> <span class="small muted">· {(s.weekdays || []).map((d) => d[0].toUpperCase() + d.slice(1)).join(', ') || 'every day'} · {s.periods.length} periods</span></span>
        <button class="link" onclick={() => editSchedule(s)}>Edit</button>
      </div>
    {/each}
    <button class="link" onclick={() => newSchedule(campus)}>+ Add a {label} schedule</button>
  {/each}

  {#if editingSchedule}
    <form class="form sched-form" onsubmit={saveSchedule}>
      <h3>{editingSchedule.campus === 'cottonwood' ? 'Cottonwood' : 'Idyllwild'} schedule</h3>
      <label>Schedule name<input bind:value={editingSchedule.name} required placeholder="Grades 1–2, Wednesday, Minimum day…" /></label>
      <fieldset class="days">
        <legend class="small">Applies on</legend>
        {#each WEEKDAYS as [d, l]}
          <label class="radio"><input type="checkbox" checked={(editingSchedule.weekdays || []).includes(d)} onchange={() => toggleDay(d)} /> {l}</label>
        {/each}
      </fieldset>
      {#each editingSchedule.periods as p, i}
        <div class="form-row period-row">
          <label>Period<input bind:value={p.name} required /></label>
          <label>Start<input type="time" bind:value={p.start} required /></label>
          <label>End<input type="time" bind:value={p.end} required /></label>
          <button type="button" class="link" aria-label="Remove {p.name}" onclick={() => removePeriod(i)}>Remove</button>
        </div>
      {/each}
      <button type="button" class="link" onclick={addPeriod}>+ Add period</button>
      {#if scheduleError}<p class="form-error" role="alert">{scheduleError}</p>{/if}
      <div class="row">
        <button class="btn primary">Save schedule</button>
        <button type="button" class="btn" onclick={() => (editingSchedule = null)}>Cancel</button>
        <button type="button" class="btn danger push" onclick={deleteSchedule}>Delete</button>
      </div>
    </form>
  {/if}
</section>

<section class="card">
  <h2>Daily briefing and alerts</h2>
  <p class="small muted">The Hub only points things out. It never changes, completes or deletes anything on its own.</p>
  <div class="pattern">
    {#each NUMS as [key, label, options]}
      <label>{label}
        <select value={ap[key]} onchange={(e) => setAlert({ [key]: Number(e.target.value) })}>
          {#each options as o}<option value={o}>{o}</option>{/each}
        </select>
      </label>
    {/each}
  </div>
  <fieldset>
    <legend class="small">Show alerts about</legend>
    {#each CATS as [key, label]}
      <label class="radio"><input type="checkbox" checked={ap.categories[key]} onchange={(e) => setAlert({ categories: { ...ap.categories, [key]: e.target.checked } })} /> {label}</label>
    {/each}
    <label class="radio"><input type="checkbox" checked={ap.endOfDayReminder} onchange={(e) => setAlert({ endOfDayReminder: e.target.checked })} /> Suggest an End-of-Day Reset after the last bell</label>
  </fieldset>
  <button class="link" onclick={async () => { await clearAlertResponses(); toast('All snoozed and dismissed alerts are showing again.'); }}>Show all snoozed and dismissed alerts again</button>
</section>

<section class="card">
  <h2>Mindful moments and nudges</h2>
  <p class="small muted">Gentle reminders that appear while the app is open on screen. Only one shows at a time, at least 20 minutes apart.</p>
  <label class="radio"><input type="checkbox" checked={mindful.enabled} onchange={(e) => setMindful({ enabled: e.target.checked })} /> Show hourly mindful moments</label>
  {#if mindful.enabled}
    <div class="row wrap">
      <label>From
        <select value={mindful.startHour} onchange={(e) => setMindful({ startHour: Number(e.target.value) })}>
          {#each HOURS as h}<option value={h}>{hourLabel(h)}</option>{/each}
        </select>
      </label>
      <label>Through
        <select value={mindful.endHour} onchange={(e) => setMindful({ endHour: Number(e.target.value) })}>
          {#each HOURS as h}<option value={h}>{hourLabel(h)}</option>{/each}
        </select>
      </label>
    </div>
  {/if}
  <label class="radio"><input type="checkbox" checked={mindful.weekdaysOnly} onchange={(e) => setMindful({ weekdaysOnly: e.target.checked })} /> School days only (Monday to Friday)</label>
  <div class="nudge-settings">
    <div class="row wrap">
      <label class="radio"><input type="checkbox" checked={mindful.water.enabled} onchange={(e) => setMindful({ water: { ...mindful.water, enabled: e.target.checked } })} /> Water reminders</label>
      {#if mindful.water.enabled}
        <label>Every
          <select value={mindful.water.everyHours} onchange={(e) => setMindful({ water: { ...mindful.water, everyHours: Number(e.target.value) } })}>
            <option value={1}>hour</option><option value={2}>2 hours</option><option value={3}>3 hours</option>
          </select>
        </label>
      {/if}
    </div>
    <div class="row wrap">
      <label class="radio"><input type="checkbox" checked={mindful.lunch.enabled} onchange={(e) => setMindful({ lunch: { ...mindful.lunch, enabled: e.target.checked } })} /> Lunch nudge</label>
      {#if mindful.lunch.enabled}<label>At<input type="time" value={mindful.lunch.time} onchange={(e) => setMindful({ lunch: { ...mindful.lunch, time: e.target.value } })} /></label>{/if}
    </div>
    <div class="row wrap">
      <label class="radio"><input type="checkbox" checked={mindful.me.enabled} onchange={(e) => setMindful({ me: { ...mindful.me, enabled: e.target.checked } })} /> A moment for yourself</label>
      {#if mindful.me.enabled}<label>At<input type="time" value={mindful.me.time} onchange={(e) => setMindful({ me: { ...mindful.me, time: e.target.value } })} /></label>{/if}
    </div>
    <div class="row wrap">
      <label class="radio"><input type="checkbox" checked={mindful.staff.enabled} onchange={(e) => setMindful({ staff: { ...mindful.staff, enabled: e.target.checked } })} /> Staff check-in reminder</label>
      {#if mindful.staff.enabled}<label>At<input type="time" value={mindful.staff.time} onchange={(e) => setMindful({ staff: { ...mindful.staff, time: e.target.value } })} /></label>{/if}
    </div>
  </div>
</section>

<section class="card">
  <h2>Your day</h2>
  <p class="small muted">The greeting follows these times. From your evening time until the next morning, the briefing and bell schedule fold away and Today shows evening ideas instead. Closing the day after midnight still counts for the day before.</p>
  <div class="form-row">
    <label>Morning starts
      <select value={times.morning} onchange={(e) => setTimes({ morning: e.target.value })}>
        {#each halfHours(240, 660) as [v, l]}<option value={v}>{l}</option>{/each}
      </select>
    </label>
    <label>Evening starts
      <select value={times.evening} onchange={(e) => setTimes({ evening: e.target.value })}>
        <option value="">Off (no evening mode)</option>
        {#each halfHours(840, 1260) as [v, l]}<option value={v}>{l}</option>{/each}
      </select>
    </label>
    <label>Bedtime (optional)
      <select value={times.bedtime} onchange={(e) => setTimes({ bedtime: e.target.value })}>
        <option value="">Not set</option>
        {#each halfHours(1200, 1530) as [v, l]}<option value={v}>{l}</option>{/each}
      </select>
    </label>
  </div>
  <p class="small muted">With a bedtime set, a quiet wind-down card shows on Today in the 45 minutes before it.</p>
</section>

<section class="card">
  <h2>Look and feel</h2>
  <p class="small muted">Pick a calm colour theme, or keep the campus colours that follow the campus you're viewing.</p>
  <div class="palette-row" role="radiogroup" aria-label="Colour theme">
    {#each Object.entries(PALETTES) as [k, p]}
      <button class="chip" role="radio" aria-checked={looks.palette === k} class:active={looks.palette === k} onclick={() => setLooks({ palette: k })}>
        {#if p.accent}<span class="swatch" style="background:{p.accent}" aria-hidden="true"></span>{/if}{p.label}
      </button>
    {/each}
  </div>
  <div class="form-row">
    <label>Seasons for
      <select value={looks.hemisphere} onchange={(e) => setLooks({ hemisphere: e.target.value })}>
        <option value="north">Northern hemisphere</option>
        <option value="south">Southern hemisphere</option>
      </select>
    </label>
    <label>Birthday month
      <select value={bday.month} onchange={(e) => setBirthday({ month: Number(e.target.value) })}>
        <option value={0}>Not set</option>
        {#each MONTHS as m, i}<option value={i + 1}>{m}</option>{/each}
      </select>
    </label>
    <label>Birthday day
      <select value={bday.day} onchange={(e) => setBirthday({ day: Number(e.target.value) })}>
        <option value={0}>Not set</option>
        {#each Array.from({ length: 31 }, (_, i) => i + 1) as d}<option value={d}>{d}</option>{/each}
      </select>
    </label>
  </div>
  <p class="small muted">On your birthday, Today shows a little card and confetti (once a year, and never if your device is set to reduce motion).</p>
</section>

<section class="card">
  <h2>Holidays</h2>
  <p class="small muted">US public holidays and a few well-known days (like Mother's Day) on the calendar, worked out on this device. A public holiday tomorrow shows in Looking ahead. Your school calendar may differ.</p>
  <label class="radio"><input type="checkbox" checked={live.meta.holidayPrefs?.enabled !== false} onchange={async (e) => { await setMeta('holidayPrefs', { enabled: e.target.checked }); toast(e.target.checked ? 'Holidays are on.' : 'Holidays are off.'); }} /> Show holidays</label>
</section>

<section class="card">
  <h2>Weather (optional)</h2>
  <p class="small muted">Off unless you turn it on. Uses Open-Meteo, a free service with no account. Only a rounded location (about 10 km) is sent, and the last forecast is kept for offline.</p>
  <label class="radio"><input type="checkbox" checked={wx.enabled} onchange={(e) => setWx({ enabled: e.target.checked })} /> Show weather on Today</label>
  {#if wx.enabled}
    <p class="small">{wx.place ? `Location: ${wx.place.name || 'set'}` : 'Choose a location:'}</p>
    <div class="row wrap">
      <button class="btn" type="button" onclick={useHere}>Use my location</button>
      <form class="row wrap" onsubmit={useCity}>
        <label class="sr-only" for="wx-city">Town or city</label>
        <input id="wx-city" bind:value={city} placeholder="Town or city" />
        <button class="btn" type="submit">Use this town</button>
      </form>
    </div>
    <label>Temperature in
      <select value={wx.unit} onchange={(e) => setWx({ unit: e.target.value })}><option value="F">°F</option><option value="C">°C</option></select>
    </label>
    {#if wxError}<p class="form-error" role="alert">{wxError}</p>{/if}
  {/if}
</section>

<section class="card">
  <h2>Welcome tour</h2>
  <p class="small muted">The three-step introduction from the first time you opened the app.</p>
  <button class="btn" onclick={() => { localStorage.setItem('apa.tour', 'pending'); window.dispatchEvent(new Event('apa:tour')); }}>Replay the tour</button>
</section>

<Backup />

<section class="card">
  <h2>About and privacy</h2>
  <p class="small">Assistant Principal Assistant is a personal, independent project. It is not an official Hemet Unified School District product and is not district-approved.</p>
  <p class="small">Everything is stored only in this browser on this device. Nothing is sent anywhere. Please do not enter confidential student information, IEP or 504 details, discipline records or private parent communications.</p>
</section>
