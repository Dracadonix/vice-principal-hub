<script>
  // Quick capture: one box, already focused. Each entry becomes a Circle Back task for later.
  import { onMount } from 'svelte';
  import { saveTask } from '../../data/repo.js';
  import { app, toast, go } from '../../app/state.svelte.js';
  let text = $state('');
  let input = $state();
  let added = $state([]);
  onMount(() => input?.focus());
  async function add(e) {
    e.preventDefault();
    const typed = text.trim();
    if (!typed) return;
    text = ''; // clear first so a quick second entry isn't wiped
    const campus = app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'shared';
    try {
      await saveTask({ title: typed, campus, category: 'Other', status: 'open' });
      added = [typed, ...added].slice(0, 5);
      toast('Captured. It is in Circle Back.');
    } catch (err) { text = typed; toast(err.message, 'error'); }
    input?.focus();
  }
</script>

<h1>Quick capture</h1>
<p class="muted">Get it out of your head. It goes to Circle Back for later.</p>
<form class="card form" onsubmit={add}>
  <label>What's on your mind?<input bind:this={input} bind:value={text} placeholder="e.g. Ask custodian about the gym lights" enterkeyhint="done" /></label>
  <div class="row"><button class="btn primary" type="submit">Capture</button><button class="btn" type="button" onclick={() => go('tasks')}>Open Circle Back</button></div>
</form>
{#if added.length}<ul class="small muted">{#each added as a}<li>Captured: {a}</li>{/each}</ul>{/if}
