<script>
  import { onMount } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { app, go } from '../../app/state.svelte.js';
  import { setForThisOpen, toggleFavorite } from './perspective.js';
  import { CATEGORIES } from './messages.js';
  import Icon from '../../ui/Icon.svelte';

  let set = $state([]);
  let i = $state(0);
  const message = $derived(set[i]);
  const stateQ = liveQuery(() => db.meta.get('perspective'));
  const isFav = $derived(message && ($stateQ?.value?.favorites || []).includes(message.id));

  onMount(async () => { set = await setForThisOpen(app.today); });
  const prev = () => (i = (i - 1 + set.length) % set.length);
  const next = () => (i = (i + 1) % set.length);

  let x0 = null;
  const start = (e) => (x0 = e.touches[0].clientX);
  const end = (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
  };
</script>

{#if message}
  <section class="card perspective-card" aria-labelledby="persp-h" aria-roledescription="carousel" ontouchstart={start} ontouchend={end}>
    <div class="card-head">
      <h2 id="persp-h" class="with-icon"><Icon name="perspective" /> A Little Perspective</h2>
      <span class="persp-cat">{CATEGORIES[message.category]}</span>
    </div>
    <div class="persp-body">
      <button class="persp-arrow" aria-label="Previous message" onclick={prev}>‹</button>
      <div class="persp-msg" aria-live="polite">
        {#key message.id}
          <div class="persp-fade">
            <blockquote>{message.text}</blockquote>
            {#if message.source}<p class="msg-source">{message.source}</p>{/if}
            {#if message.reflect}<p class="msg-reflect"><strong>Think about today:</strong> {message.reflect}</p>
            {:else if message.note}<p class="msg-reflect msg-note"><strong>A little note:</strong> {message.note}</p>{/if}
          </div>
        {/key}
      </div>
      <button class="persp-arrow" aria-label="Next message" onclick={next}>›</button>
    </div>
    <div class="persp-foot">
      <div class="persp-dots" role="tablist" aria-label="Today's messages">
        {#each set as m, n}
          <button role="tab" aria-selected={n === i} aria-label={CATEGORIES[m.category]} class:on={n === i} onclick={() => (i = n)}></button>
        {/each}
      </div>
      <div class="row">
        <button class="link" aria-pressed={isFav} onclick={() => toggleFavorite(message.id)}>{isFav ? '♥ Saved' : '♡ Save to favorites'}</button>
        <button class="link" onclick={() => go('perspective')}>Browse all</button>
      </div>
    </div>
  </section>
{/if}
