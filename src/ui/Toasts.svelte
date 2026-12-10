<script>
  import { app } from '../app/state.svelte.js';
</script>

<div class="toasts" role="status" aria-live="polite">
  {#each app.toasts as t (t.id)}
    <div class="toast toast-{t.kind}">{t.text}</div>
  {/each}
</div>
