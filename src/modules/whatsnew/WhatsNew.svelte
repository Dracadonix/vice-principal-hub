<script>
  import { onMount } from 'svelte';
  import { RELEASES, VERSION, markReleaseSeen } from '../../app/releases.js';
  import { formatLongDate } from '../../data/dates.js';
  import { seen } from '../../app/state.svelte.js';
  onMount(() => { markReleaseSeen(); seen.release = false; });
</script>

<h1>What's new</h1>
<p class="muted">You're on version {VERSION}.</p>
{#each RELEASES as r, i}
  <section class="card release">
    <h2>Version {r.version} <span class="muted small">· {formatLongDate(r.date)}</span></h2>
    <p class="release-title">{r.title}</p>
    <ul>{#each r.notes as n}<li>{n}</li>{/each}</ul>
  </section>
{/each}
