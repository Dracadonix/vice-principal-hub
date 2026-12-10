<script>
  import { onMount } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db } from './data/db.js';
  import { seedIfEmpty } from './data/seed.js';
  import { campusForDate, VIEWS, VIEW_LABELS, DEFAULT_PATTERN } from './data/campus.js';
  import { formatLongDate } from './data/dates.js';
  import { app, tick, setView, seen, ui } from './app/state.svelte.js';
  import Tour from './modules/care/Tour.svelte';
  let tourOpen = $state(false);
  const checkTour = () => { try { tourOpen = localStorage.getItem('apa.tour') === 'pending'; } catch { tourOpen = false; } };
  if (typeof window !== 'undefined') window.addEventListener('apa:tour', checkTour);
  import { VERSION } from './app/releases.js';
  import { ROUTES, NAV_ROUTES, resolveRoute } from './app/routes.js';
  import Toasts from './ui/Toasts.svelte';
  import Icon from './ui/Icon.svelte';
  import Disclaimer from './ui/Disclaimer.svelte';
  import MindfulMoment from './modules/mindful/MindfulMoment.svelte';
  import { startLive, computeBriefing, live } from './app/live.svelte.js';
  import { applyPalette, seasonFor, SEASON_LABELS, SEASON_MARKS } from './modules/care/looks.js';
  import { gate, startGate, OWNER_PATH } from './keepsake/gate.svelte.js';
  startLive();
  startGate();

  let ready = $state(false);
  let failed = $state('');

  const patternQ = liveQuery(() => db.meta.get('weeklyPattern'));
  const overridesQ = liveQuery(() => db.dayOverrides.toArray());

  // Hidden-until-revealed pages load on demand, so nothing of them is in
  // her app until the owner reveals them (see src/keepsake/).
  let hash = $state(location.hash);
  let extra = $state(null); // { route } once revealed
  $effect(() => {
    if (!gate.published) { extra = null; return; }
    let gone = false;
    import('./keepsake/recipient.js').then((m) => { if (!gone && gate.published) extra = { route: m.route }; });
    return () => { gone = true; };
  });
  const navRoutes = $derived.by(() => {
    if (!extra) return NAV_ROUTES;
    const i = NAV_ROUTES.findIndex((r) => r.path === 'perspective');
    return i < 0 ? [...NAV_ROUTES, extra.route] : [...NAV_ROUTES.slice(0, i), extra.route, ...NAV_ROUTES.slice(i)];
  });
  function resolve(h) {
    const path = (h || '').replace(/^#\/?/, '').split('/')[0];
    if (path === OWNER_PATH) return { route: { path: OWNER_PATH, owner: true }, arg: '' };
    if (extra && gate.published && path === extra.route.path) return { route: extra.route, arg: '' };
    return resolveRoute(h);
  }
  const current = $derived(resolve(hash));
  const loadOwner = () => import('./keepsake/Admin.svelte');

  let topbarH = $state(72);
  let moreOpen = $state(false);

  onMount(() => {
    const onHash = () => {
      hash = location.hash;
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    const timer = setInterval(tick, 30000);
    const onVisible = () => document.visibilityState === 'visible' && tick();
    document.addEventListener('visibilitychange', onVisible);

    seedIfEmpty()
      .then(async () => {
        if (!app.view) {
          const pattern = (await db.meta.get('weeklyPattern'))?.value;
          const today = campusForDate(app.today, pattern, await db.dayOverrides.toArray());
          setView(today === 'cottonwood' || today === 'idyllwild' ? today : 'both');
        }
        ready = true;
        checkTour();
      })
      .catch((e) => {
        console.error(e);
        failed = 'The Hub could not open its storage on this device. Private browsing mode can cause this.';
      });

    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(timer);
    };
  });

  const pattern = $derived($patternQ?.value || DEFAULT_PATTERN);
  const overrides = $derived($overridesQ || []);
  const Page = $derived(current.route.component);
  const season = $derived(seasonFor(app.today, live.meta.looks?.hemisphere || 'north'));
  const attention = $derived(ready ? computeBriefing(app.today, app.nowMin, app.view || 'both').groups.needsAttention.length : 0);

  // Campus color theme follows the selected view (display only).
  $effect(() => {
    const theme = app.view || 'both';
    document.documentElement.dataset.theme = theme;
    applyPalette(live.meta.looks?.palette || 'campus'); // a calm colour theme, if she picked one
    const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  });
</script>

<div class="shell" style="--topbar-h: {topbarH}px">
  <header class="topbar" bind:offsetHeight={topbarH}>
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">AP</span>
      <div>
        <div class="brand-name">Assistant Principal Assistant</div>
        <div class="brand-date">{formatLongDate(app.today)}<span class="season-tag" title="Season">{SEASON_MARKS[season]} {SEASON_LABELS[season]}</span></div>
      </div>
    </div>
    <a class="bell-link" href="#/dashboard" aria-label="{attention} items need attention">
      <Icon name="bell" size={22} />{#if attention}<span class="bell-count">{attention}</span>{/if}
    </a>
    <div class="view-switch" role="radiogroup" aria-label="Campus view">
      {#each VIEWS as v}
        <button
          role="radio"
          aria-checked={app.view === v}
          class:active={app.view === v}
          class="view-{v}"
          onclick={() => setView(v)}>{VIEW_LABELS[v]}</button>
      {/each}
    </div>
  </header>

  <nav class="nav" aria-label="Main">
    {#each navRoutes as r}
      <a href="#/{r.path}" class:secondary={!r.phone} onclick={() => (moreOpen = false)} class:active={current.route.path === r.path || (r.path === 'tools' && current.route.tool)} aria-current={current.route.path === r.path ? 'page' : undefined}>
        <span class="nav-icon"><Icon name={r.icon} size={22} /></span>
        <span class="nav-label">{r.label}</span>
        {#if r.path === 'whats-new' && seen.release}<span class="new-badge">New v{VERSION}</span>{/if}
      </a>
    {/each}
    <button class="nav-more" class:active={!current.route.phone || current.route.tool} aria-expanded={moreOpen} aria-controls="more-sheet" onclick={() => (moreOpen = !moreOpen)}>
      <span class="nav-icon"><Icon name="more" size={22} /></span>
      <span class="nav-label">More</span>
      {#if seen.release}<span class="new-dot" aria-label="Something new"></span>{/if}
    </button>
  </nav>
  {#if moreOpen}
    <div class="more-backdrop" onclick={() => (moreOpen = false)} aria-hidden="true"></div>
    <div class="more-sheet" id="more-sheet" role="menu" aria-label="More sections">
      {#each navRoutes.filter((r) => !r.phone) as r}
        <a role="menuitem" href="#/{r.path}" class:active={current.route.path === r.path || (r.path === 'tools' && current.route.tool)} onclick={() => (moreOpen = false)}><Icon name={r.icon} size={22} /> {r.label}{#if r.path === 'whats-new' && seen.release}<span class="new-badge">New v{VERSION}</span>{/if}</a>
      {/each}
    </div>
  {/if}

  <main class="main">
    {#if failed}
      <div class="card error-card">{failed}</div>
    {:else if ready && current.route.owner}
      {#await loadOwner() then m}<m.default />{/await}
    {:else if ready}
      <Page arg={current.arg} {pattern} {overrides} />
    {:else}
      <p class="muted">Opening…</p>
    {/if}
  </main>
</div>

{#if ready}<MindfulMoment />
<Disclaimer />
{#if tourOpen && !ui.disclaimerOpen}<Tour onclose={() => (tourOpen = false)} />{/if}{/if}
<Toasts />
