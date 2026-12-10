<script>
  import { app } from '../../app/state.svelte.js';
  import { BANDS, BAND_ORDER } from '../checkin/steps.js';
  import { JOKES, RIDDLES, WOULD_YOU_RATHER, STARTERS, ageGroup, pickFor } from './content.js';
  import TicTacToe from './TicTacToe.svelte';
  import Rps from './Rps.svelte';
  import BrainBreak from './BrainBreak.svelte';
  import Certificate from './Certificate.svelte';

  let { arg } = $props();
  const TABS = [
    ['ttt', '⭕', 'Tic-tac-toe'], ['rps', '✊', 'Rock, paper, scissors'], ['jokes', '😂', 'Jokes and riddles'],
    ['wyr', '🤔', 'Would you rather'], ['talk', '💬', 'Talk starters'], ['move', '🤸', 'Brain breaks'], ['cert', '⭐', 'Good news certificate'],
  ];
  let tab = $state(TABS.some((t) => t[0] === arg) ? arg : 'ttt');
  let bandKey = $state(localStorage.getItem('apa.checkinBand') || 'primary');
  $effect(() => localStorage.setItem('apa.checkinBand', bandKey));
  const group = $derived(ageGroup(bandKey));

  let n = $state(0);
  let reveal = $state(false);
  let kind = $state('joke');
  const joke = $derived(pickFor((kind === 'joke' ? JOKES : RIDDLES)[group], app.today, n));
  const wyr = $derived(pickFor(WOULD_YOU_RATHER[group], app.today, n));
  const talk = $derived(pickFor(STARTERS[group], app.today, n));
  function another() { n += 1; reveal = false; }
  function pick(t) { tab = t; n = 0; reveal = false; }
</script>

<div class="page-head no-print">
  <div>
    <h1>Student Corner</h1>
    <p class="muted">Quick games and fun for a few minutes with a student. Everything works offline.</p>
  </div>
</div>

<div class="sc-tabs no-print" role="tablist" aria-label="Activities">
  {#each TABS as [k, e, l]}
    <button role="tab" aria-selected={tab === k} class:on={tab === k} onclick={() => pick(k)}><span aria-hidden="true">{e}</span> {l}</button>
  {/each}
</div>

{#if ['jokes', 'wyr', 'talk'].includes(tab)}
  <div class="row wrap no-print" role="radiogroup" aria-label="Grade level">
    {#each BAND_ORDER as k}<button class="chip" role="radio" aria-checked={bandKey === k} class:active={bandKey === k} onclick={() => { bandKey = k; n = 0; reveal = false; }}>{BANDS[k].label}</button>{/each}
  </div>
{/if}

<section class="card kid-card sc-card">
  {#if tab === 'ttt'}<TicTacToe />
  {:else if tab === 'rps'}<Rps />
  {:else if tab === 'move'}<BrainBreak />
  {:else if tab === 'cert'}<Certificate />
  {:else if tab === 'jokes'}
    <div class="game">
      <div class="row center" role="group" aria-label="Jokes or riddles">
        <button class="chip" class:active={kind === 'joke'} aria-pressed={kind === 'joke'} onclick={() => { kind = 'joke'; n = 0; reveal = false; }}>Joke of the day</button>
        <button class="chip" class:active={kind === 'riddle'} aria-pressed={kind === 'riddle'} onclick={() => { kind = 'riddle'; n = 0; reveal = false; }}>Riddle</button>
      </div>
      <p class="kid-q center">{joke[0]}</p>
      {#if reveal}<p class="sc-answer" aria-live="polite">{joke[1]}</p>
      {:else}<div class="row center"><button class="btn primary big" onclick={() => (reveal = true)}>{kind === 'joke' ? 'Tell me!' : 'Show the answer'}</button></div>{/if}
      <div class="row center"><button class="link" onclick={another}>Another one</button></div>
    </div>
  {:else if tab === 'wyr'}
    <div class="game"><p class="kid-q center">{wyr}</p><p class="kid-sub center">Why?</p><div class="row center"><button class="btn big" onclick={another}>Another one</button></div></div>
  {:else if tab === 'talk'}
    <div class="game"><p class="kid-q center">{talk}</p><div class="row center"><button class="btn big" onclick={another}>Another one</button></div></div>
  {/if}
</section>
