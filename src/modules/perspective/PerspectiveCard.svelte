<script>
  import { onMount } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { app, go } from '../../app/state.svelte.js';
  import { messageForDate, toggleFavorite } from './perspective.js';
  import { CATEGORIES } from './messages.js';
  import Icon from '../../ui/Icon.svelte';

  let message = $state(null);
  const stateQ = liveQuery(() => db.meta.get('perspective'));
  const isFav = $derived(message && ($stateQ?.value?.favorites || []).includes(message.id));

  onMount(async () => { message = await messageForDate(app.today); });
</script>

{#if message}
  <section class="card perspective-card" aria-labelledby="persp-h">
    <div class="card-head">
      <h2 id="persp-h" class="with-icon"><Icon name="perspective" /> A Little Perspective</h2>
      <span class="small muted">{CATEGORIES[message.category]}</span>
    </div>
    <blockquote>{message.text}</blockquote>
    {#if message.source}<p class="msg-source">{message.source}</p>{/if}
    {#if message.reflect}<p class="msg-reflect"><strong>Think about today:</strong> {message.reflect}</p>{/if}
    <div class="row">
      <button class="link" aria-pressed={isFav} onclick={() => toggleFavorite(message.id)}>{isFav ? '♥ Saved to favorites' : '♡ Save to favorites'}</button>
      <button class="link" onclick={() => go('perspective')}>Browse more</button>
    </div>
  </section>
{/if}
