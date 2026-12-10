<script>
  // A short notice shown each time the app is opened (once per launch).
  const KEY = 'apa.disclaimerSeen';
  import { ui } from '../app/state.svelte.js';
  let open = $state(!sessionStorage.getItem(KEY));
  $effect(() => { ui.disclaimerOpen = open; });
  let btn = $state();
  $effect(() => { if (open) btn?.focus(); });
  function close() { sessionStorage.setItem(KEY, '1'); open = false; }
</script>

{#if open}
  <div class="disclaimer-backdrop">
    <div class="disclaimer" role="dialog" aria-modal="true" aria-labelledby="disc-h">
      <h2 id="disc-h">A quick note</h2>
      <p>This is a personal birthday gift, made by family. It is not an official Hemet Unified School District app, and it isn't endorsed by the district.</p>
      <p>Everything you enter stays only on this device. Please don't enter confidential student information, like full names, IEP or 504 details, or discipline records.</p>
      <button class="btn primary" bind:this={btn} onclick={close}>Got it</button>
    </div>
  </div>
{/if}
