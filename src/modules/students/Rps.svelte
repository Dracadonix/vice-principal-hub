<script>
  import { RPS, rpsResult, smartRpsPlay } from './ttt.js';
  let smart = $state(localStorage.getItem('apa.rpsSmart') === '1');
  $effect(() => localStorage.setItem('apa.rpsSmart', smart ? '1' : '0'));
  let history = []; // { you, cpu } for this session only, never saved
  let hunch = $state(null);
  let phase = $state('pick'); // pick | count | show
  let count = $state('');
  let you = $state(null);
  let cpu = $state(null);
  let score = $state({ win: 0, lose: 0, tie: 0 });
  const outcome = $derived(you && cpu ? rpsResult(you, cpu) : null);
  const icon = (id) => RPS.find((r) => r[0] === id)?.[1];

  function go(choice) {
    if (phase === 'count') return;
    you = choice; cpu = null; phase = 'count';
    const words = ['Rock…', 'Paper…', 'Scissors…', 'Shoot!'];
    words.forEach((w, i) => setTimeout(() => {
      count = w;
      if (i === words.length - 1) {
        if (smart) {
          const p = smartRpsPlay(history);
          cpu = p.move;
          hunch = p.guess === you ? p.guess : null;
        } else { cpu = RPS[Math.floor(Math.random() * 3)][0]; hunch = null; }
        history = [...history, { you, cpu }].slice(-30);
        score[rpsResult(you, cpu)] += 1;
        phase = 'show';
      }
    }, i * 450));
  }
</script>

<div class="game">
  <div class="row wrap center" role="radiogroup" aria-label="Computer">
    <button class="chip" role="radio" aria-checked={!smart} class:active={!smart} onclick={() => { smart = false; history = []; score = { win: 0, lose: 0, tie: 0 }; }}>Just luck</button>
    <button class="chip" role="radio" aria-checked={smart} class:active={smart} onclick={() => { smart = true; history = []; score = { win: 0, lose: 0, tie: 0 }; }}>Smart (learns your patterns)</button>
  </div>
  {#if phase === 'count'}
    <p class="rps-count" aria-live="assertive">{count}</p>
  {:else if phase === 'show'}
    <div class="rps-show">
      <div><span class="rps-big">{icon(you)}</span><p>You</p></div>
      <span class="rps-vs">vs</span>
      <div><span class="rps-big">{icon(cpu)}</span><p>Computer</p></div>
    </div>
    <p class="game-status" aria-live="polite">{outcome === 'win' ? 'You win! 🎉' : outcome === 'lose' ? 'Computer wins!' : "It's a tie!"}</p>
    {#if smart && hunch}<p class="small muted center rps-hunch">I had a hunch you'd pick {hunch}! 🤔</p>{/if}
  {:else}
    <p class="game-status">Pick one!</p>
  {/if}
  <div class="rps-picks">
    {#each RPS as [id, e, l]}
      <button class="kid-choice" aria-label={l} onclick={() => go(id)} disabled={phase === 'count'}><span class="kid-emoji">{e}</span>{l}</button>
    {/each}
  </div>
  <p class="game-score">You {score.win} · Computer {score.lose} · Ties {score.tie}</p>
</div>
