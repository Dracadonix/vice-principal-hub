<script>
  import { IDEA_GROUPS, EVENING_REMINDERS, pickIdeas } from './ideas.js';
  import Icon from '../../ui/Icon.svelte';
  import { go } from '../../app/state.svelte.js';

  // A new random start each time the app opens; "Another" steps through.
  const seed = Math.floor(Math.random() * 1000);
  let offsets = $state({});
  const ideas = $derived(pickIdeas(seed, offsets));
  const reminder = EVENING_REMINDERS[seed % EVENING_REMINDERS.length];
</script>

<section class="card evening" aria-labelledby="eve-h">
  <h2 id="eve-h" class="with-icon"><Icon name="moon" /> Your evening</h2>
  <p class="evening-reminder">{reminder}</p>
  <div class="evening-grid">
    {#each Object.entries(IDEA_GROUPS) as [key, g]}
      <div class="evening-idea">
        <p class="evening-label">{g.label}</p>
        <p class="evening-text">{ideas[key]}</p>
        <button class="link small" onclick={() => (offsets[key] = (offsets[key] || 0) + 1)}>Another idea</button>
      </div>
    {/each}
  </div>
  <p class="small muted">Had a good moment today? <button class="link" onclick={() => go('wins')}>Add it to your wins jar.</button></p>
</section>
