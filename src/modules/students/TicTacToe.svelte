<script>
  import { winner, easyMove } from './ttt.js';
  let mode = $state('computer'); // 'computer' or 'two'
  let board = $state(Array(9).fill(null));
  let turn = $state('X');
  let score = $state({ X: 0, O: 0, draw: 0 });
  const result = $derived(winner(board));
  const names = $derived(mode === 'computer' ? { X: 'You', O: 'Computer' } : { X: 'X', O: 'O' });

  function play(i) {
    if (board[i] || result || (mode === 'computer' && turn === 'O')) return;
    board[i] = turn;
    if (finish()) return;
    turn = turn === 'X' ? 'O' : 'X';
    if (mode === 'computer') setTimeout(computer, 450);
  }
  function computer() {
    const m = easyMove(board, 'O', 'X');
    if (m < 0) return;
    board[m] = 'O';
    if (!finish()) turn = 'X';
  }
  function finish() {
    const r = winner(board);
    if (r) score[r.mark] += 1;
    return !!r;
  }
  function again() { board = Array(9).fill(null); turn = 'X'; }
  function setMode(m) { mode = m; score = { X: 0, O: 0, draw: 0 }; again(); }
</script>

<div class="game">
  <div class="row wrap center" role="group" aria-label="Players">
    <button class="chip" class:active={mode === 'computer'} aria-pressed={mode === 'computer'} onclick={() => setMode('computer')}>Play the computer</button>
    <button class="chip" class:active={mode === 'two'} aria-pressed={mode === 'two'} onclick={() => setMode('two')}>Two players</button>
  </div>
  <p class="game-status" aria-live="polite">
    {#if result?.mark === 'draw'}It's a tie!{:else if result}{mode === 'computer' ? (result.mark === 'X' ? 'You win! 🎉' : 'Computer wins this time.') : `${result.mark} wins! 🎉`}{:else}{mode === 'computer' ? (turn === 'X' ? 'Your turn (X)' : 'Thinking…') : `${turn}'s turn`}{/if}
  </p>
  <div class="ttt" role="grid" aria-label="Tic-tac-toe board">
    {#each board as cell, i}
      <button class="ttt-cell" class:win={result?.line.includes(i)} class:o={cell === 'O'} aria-label="Square {i + 1}{cell ? `, ${cell}` : ''}" onclick={() => play(i)}>{cell || ''}</button>
    {/each}
  </div>
  <p class="game-score">{names.X} {score.X} · {names.O} {score.O} · Ties {score.draw}</p>
  {#if result}<div class="row center"><button class="btn primary big" onclick={again}>Play again</button></div>{/if}
</div>
