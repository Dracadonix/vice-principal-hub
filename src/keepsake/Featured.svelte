<script>
  // A featured message on the dashboard, after the reveal only.
  import { liveQuery } from 'dexie';
  import { revealedMessages, featuredForDay } from './store.js';
  import { app } from '../app/state.svelte.js';

  const q = liveQuery(() => revealedMessages());
  const pick = $derived(featuredForDay($q || [], app.today));
</script>

{#if pick}
  <aside class="card kw-featured" aria-label="Kind Words">
    <p class="kw-kicker">Kind Words</p>
    <p class="kw-ftext">“{pick.text}”</p>
    <p class="small muted">— {pick.from} · <a href="#/kind-words">See them all</a></p>
  </aside>
{/if}

<style>
  .kw-featured { border-left: 4px solid var(--accent); }
  .kw-kicker { text-transform: uppercase; letter-spacing: 0.08em; font-size: 0.75rem; font-weight: 700; color: var(--accent); margin-bottom: 0.3rem; }
  .kw-ftext { font-family: var(--serif); font-size: 1.1rem; line-height: 1.55; white-space: pre-line; }
  .kw-ftext, .small { margin-bottom: 0.2rem; }
</style>
