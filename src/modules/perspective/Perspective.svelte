<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { MESSAGES, CATEGORIES } from './messages.js';
  import { toggleFavorite } from './perspective.js';
  import { formatShortDate } from '../../data/dates.js';

  const stateQ = liveQuery(() => db.meta.get('perspective'));
  const favorites = $derived($stateQ?.value?.favorites || []);
  const history = $derived([...($stateQ?.value?.history || [])].reverse());

  let tab = $state('all'); // all | favorites | history
  let category = $state('');

  const byId = Object.fromEntries(MESSAGES.map((m) => [m.id, m]));

  const list = $derived.by(() => {
    let items;
    if (tab === 'favorites') items = favorites.map((id) => byId[id]).filter(Boolean).map((m) => ({ m }));
    else if (tab === 'history') items = history.map((h) => ({ m: byId[h.id], date: h.date })).filter((x) => x.m);
    else items = MESSAGES.map((m) => ({ m }));
    return category ? items.filter((x) => x.m.category === category) : items;
  });
</script>

<h1>A Little Perspective</h1>
<p class="muted">A new reminder appears on your dashboard each day: encouragement, a little humor, philosophy to ponder, and Chinese, Japanese and Spanish proverbs. Save the ones worth keeping.</p>

<div class="toolbar">
  <div class="tabs" role="tablist">
    <button role="tab" aria-selected={tab === 'all'} class:active={tab === 'all'} onclick={() => (tab = 'all')}>All</button>
    <button role="tab" aria-selected={tab === 'favorites'} class:active={tab === 'favorites'} onclick={() => (tab = 'favorites')}>Favorites ({favorites.length})</button>
    <button role="tab" aria-selected={tab === 'history'} class:active={tab === 'history'} onclick={() => (tab = 'history')}>Recently shown</button>
  </div>
  <label class="inline">
    <span class="sr-only">Category</span>
    <select bind:value={category}>
      <option value="">All categories</option>
      {#each Object.entries(CATEGORIES) as [k, label]}<option value={k}>{label}</option>{/each}
    </select>
  </label>
</div>

{#if list.length === 0}
  <p class="card muted">{tab === 'favorites' ? 'No favorites yet. Tap the heart on any message to save it.' : 'Nothing here yet.'}</p>
{:else}
  <ul class="msg-list">
    {#each list as { m, date }, i (m.id + (date || '') + i)}
      <li class="card msg">
        <div>
          <blockquote>{m.text}</blockquote>
          {#if m.source}<p class="msg-source">{m.source}</p>{/if}
          {#if m.reflect}<p class="msg-reflect"><strong>Think about today:</strong> {m.reflect}</p>{/if}
        </div>
        <div class="row small muted">
          <span>{CATEGORIES[m.category]}{date ? ` · ${formatShortDate(date)}` : ''}</span>
          <button class="link" aria-pressed={favorites.includes(m.id)} aria-label={favorites.includes(m.id) ? 'Remove from favorites' : 'Save to favorites'} onclick={() => toggleFavorite(m.id)}>{favorites.includes(m.id) ? '♥' : '♡'}</button>
        </div>
      </li>
    {/each}
  </ul>
{/if}
