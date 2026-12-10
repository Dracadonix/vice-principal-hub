<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { formatLongDate } from '../../data/dates.js';
  import { app } from '../../app/state.svelte.js';
  import { CERT_REASONS } from './content.js';
  // Nothing typed here is saved. It only exists until you leave the page.
  const profileQ = liveQuery(() => db.meta.get('profile'));
  let format = $state('cert'); // 'cert' (half page) or 'slips' (8 per page, to keep on hand)
  let name = $state('');
  let reason = $state(CERT_REASONS[0]);
  let note = $state('');
  let signed = $state('');
  $effect(() => { if (!signed && $profileQ?.value?.name) signed = $profileQ.value.name; });
  const line = '________________';
</script>

<div class="game cert-form no-print">
  <div class="row wrap center" role="group" aria-label="Format">
    <button class="chip" class:active={format === 'cert'} aria-pressed={format === 'cert'} onclick={() => (format = 'cert')}>Certificate (half page)</button>
    <button class="chip" class:active={format === 'slips'} aria-pressed={format === 'slips'} onclick={() => (format = 'slips')}>Good news slips (8 per page)</button>
  </div>
  {#if format === 'cert'}
    <div class="form-row">
      <label>Student's first name<input bind:value={name} placeholder="Leave blank to write it by hand" /></label>
      <label>Signed<input bind:value={signed} placeholder="Your name" /></label>
    </div>
    <div class="row wrap">{#each CERT_REASONS as r}<button class="chip" class:active={reason === r} aria-pressed={reason === r} onclick={() => (reason = r)}>{r}</button>{/each}</div>
    <label>A note for the teacher (optional)<input bind:value={note} placeholder="e.g. They helped a new student find the library." /></label>
  {:else}
    <label>Signed<input bind:value={signed} placeholder="Your name" /></label>
    <p class="small muted">Print a sheet, cut them apart and keep a stack in your office. Fill in the blanks by hand.</p>
  {/if}
  <p class="small muted">Nothing here is saved. The student carries it back to class and hands it to their teacher.</p>
  <button class="btn primary" onclick={() => window.print()}>Print</button>
</div>

{#if format === 'cert'}
  <div class="certificate print-area" aria-label="Good news certificate">
    <p class="cert-kicker">⭐ Good News from the Office ⭐</p>
    <p class="cert-small">Dear teacher,</p>
    <p class="cert-name">{name || line}</p>
    <p class="cert-small">had a great visit to the office today for</p>
    <p class="cert-reason">{reason}</p>
    {#if note}<p class="cert-note">{note}</p>{/if}
    <p class="cert-small">Please give them a high five! 🙌</p>
    <div class="cert-foot"><span>{formatLongDate(app.today)}</span><span class="cert-sign">{signed || "\u00a0"}<br /><small>Assistant Principal</small></span></div>
  </div>
{:else}
  <div class="slips print-area" aria-label="Good news slips">
    {#each Array(8) as _}
      <div class="slip">
        <p class="slip-kicker">⭐ Good News! ⭐</p>
        <p>Dear teacher, <span class="slip-blank"></span></p>
        <p>had a great office visit for:</p>
        <p class="slip-boxes">☐ Kindness &nbsp; ☐ Hard work &nbsp; ☐ Great choice<br />☐ Helping others &nbsp; ☐ <span class="slip-blank short"></span></p>
        <p class="slip-sign">{signed || ''} · Assistant Principal</p>
      </div>
    {/each}
  </div>
{/if}
