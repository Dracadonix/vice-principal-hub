<script>
  import { TOOL_ROUTES } from '../../app/routes.js';
  import { go } from '../../app/state.svelte.js';
  import Icon from '../../ui/Icon.svelte';
</script>

<div class="page-head">
  <div>
    <h1>Tools</h1>
    <p class="muted">Extra helpers for running two campuses. Everything stays on this device.</p>
  </div>
</div>

<div class="tool-grid">
  {#each TOOL_ROUTES as t}
    <button class="card tool-card" onclick={() => go(t.path)}>
      <span class="tool-icon"><Icon name={t.icon} size={26} /></span>
      <span class="tool-name">{t.label}</span>
      <span class="small muted">{t.blurb}</span>
    </button>
  {/each}
</div>
