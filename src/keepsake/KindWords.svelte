<script>
  // What she sees after the reveal. With preview=true the owner sees the
  // same page privately before revealing (approved messages only).
  import { liveQuery } from 'dexie';
  import { revealedMessages, toggleFavorite } from './store.js';
  import { formatLongDate } from '../data/dates.js';
  import Photos from './Photos.svelte';

  let { preview = false } = $props();

  const q = liveQuery(() => revealedMessages({ preview }));
  const all = $derived($q || []);

  let tab = $state('all'); // all | favorites
  let role = $state('');
  const roles = $derived([...new Set(all.map((m) => m.role))].sort());
  const list = $derived(all.filter((m) => (tab === 'all' || m.favorite) && (!role || m.role === role)));
  const favCount = $derived(all.filter((m) => m.favorite).length);

  async function fav(m) {
    if (preview) return; // favorites are hers to choose
    await toggleFavorite(m.id);
  }
</script>

<div class="kw">
  <header class="kw-head">
    <h1>Kind Words</h1>
    <p class="muted">Messages from people who know you, and wanted you to know what you mean to them.</p>
  </header>

  {#if all.length}
    <div class="toolbar">
      <div class="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'all'} class:active={tab === 'all'} onclick={() => (tab = 'all')}>All ({all.length})</button>
        <button role="tab" aria-selected={tab === 'favorites'} class:active={tab === 'favorites'} onclick={() => (tab = 'favorites')}>Favorites ({favCount})</button>
      </div>
      {#if roles.length > 1}
        <label class="inline"><span class="sr-only">From</span>
          <select bind:value={role}>
            <option value="">From everyone</option>
            {#each roles as r}<option value={r}>{r === 'Staff' || r === 'Family' ? r : r + 's'}</option>{/each}
          </select>
        </label>
      {/if}
    </div>
  {/if}

  {#if !all.length}
    <p class="card muted">{preview ? 'No approved messages yet. Approve a message to see it here.' : 'Nothing here yet.'}</p>
  {:else if !list.length}
    <p class="card muted">{tab === 'favorites' ? 'No favorites yet. Tap the heart on a message to keep it close.' : 'No messages match.'}</p>
  {:else}
    <ul class="plain kw-list">
      {#each list as m (m.id)}
        <li class="kw-card">
          <span class="kw-mark" aria-hidden="true">“</span>
          <p class="kw-text">{m.text}</p>
          <Photos messageId={m.id} {preview} />
          <div class="kw-foot">
            <div>
              <p class="kw-from">{m.from}</p>
              <p class="small muted">{m.role}{m.receivedOn ? ` · ${formatLongDate(m.receivedOn)}` : ''}</p>
            </div>
            <button class="link kw-fav" aria-pressed={m.favorite} aria-label={m.favorite ? 'Remove from favorites' : 'Save to favorites'} disabled={preview} onclick={() => fav(m)}>{m.favorite ? '♥' : '♡'}</button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .kw-head { margin-bottom: 1rem; }
  .kw-list { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); list-style: none; padding: 0; margin: 0; }
  .kw-card {
    position: relative; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius);
    box-shadow: var(--shadow); padding: 1.4rem 1.3rem 1rem; display: flex; flex-direction: column; gap: 0.6rem;
  }
  .kw-mark { position: absolute; top: 0.1rem; left: 0.7rem; font-family: var(--serif); font-size: 3rem; line-height: 1; color: var(--accent); opacity: 0.25; }
  .kw-text { font-family: var(--serif); font-size: 1.12rem; line-height: 1.6; white-space: pre-line; margin: 0.4rem 0 0; }
  .kw-foot { display: flex; justify-content: space-between; align-items: flex-end; gap: 0.6rem; margin-top: auto; border-top: 1px solid var(--line); padding-top: 0.6rem; }
  .kw-from { font-weight: 650; margin: 0; }
  .kw-foot .small { margin: 0; }
  .kw-fav { font-size: 1.5rem; color: var(--accent); min-width: 44px; min-height: 44px; }
</style>
