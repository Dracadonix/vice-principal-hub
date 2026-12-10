<script>
  import { live } from '../../app/live.svelte.js';
  import { getWeather, defaultUnit } from './weather.js';
  const prefs = $derived(live.meta.weatherPrefs);
  let w = $state(null);
  $effect(() => {
    const p = prefs;
    if (!p?.enabled || !p.place) { w = null; return; }
    getWeather(p.place, p.unit || defaultUnit()).then((r) => (w = r));
  });
</script>

{#if prefs?.enabled && w}
  <section class="card weather" aria-labelledby="wx-h">
    <h2 id="wx-h" class="glance-title">Weather · {prefs.place.name || 'your area'}</h2>
    {#if w.error}
      <p class="muted">{w.error}</p>
    {:else}
      <p class="wx-now"><span aria-hidden="true">{w.now.mark}</span> <strong>{w.now.temp}°{w.unit}</strong> {w.now.text} · high {w.today.high}°, low {w.today.low}°</p>
      <p class="small muted">Tomorrow: {w.tomorrow.text.toLowerCase()}, {w.tomorrow.high}°/{w.tomorrow.low}°{w.tomorrow.rain ? `, ${w.tomorrow.rain}% chance of rain` : ''}</p>
      {#if w.umbrella}<p class="wx-umbrella">☂️ Umbrella tomorrow.</p>{/if}
      {#if w.stale}<p class="small muted">Showing the last forecast (offline).</p>{/if}
    {/if}
  </section>
{/if}
