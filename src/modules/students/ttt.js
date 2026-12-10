// Tic-tac-toe rules and an easy computer player. Pure.
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export function winner(b) {
  for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return { mark: b[a], line: [a, c, d] };
  return b.every(Boolean) ? { mark: 'draw', line: [] } : null;
}

function finishing(b, mark) {
  for (const l of LINES) {
    const marks = l.map((i) => b[i]);
    if (marks.filter((m) => m === mark).length === 2 && marks.includes(null)) return l[marks.indexOf(null)];
  }
  return -1;
}

/**
 * Easy computer: takes a win or blocks only some of the time, otherwise plays
 * a random open square, so kids win plenty.
 */
export function easyMove(b, me, them, rng = Math.random) {
  const open = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (!open.length) return -1;
  const win = finishing(b, me);
  if (win >= 0 && rng() < 0.6) return win;
  const block = finishing(b, them);
  if (block >= 0 && rng() < 0.4) return block;
  return open[Math.floor(rng() * open.length)];
}

export const RPS = [['rock', '✊', 'Rock'], ['paper', '✋', 'Paper'], ['scissors', '✌️', 'Scissors']];
export function rpsResult(a, b) {
  if (a === b) return 'tie';
  return (a === 'rock' && b === 'scissors') || (a === 'paper' && b === 'rock') || (a === 'scissors' && b === 'paper') ? 'win' : 'lose';
}

/** Score a board for `me` with minimax (perfect play). Faster wins score higher. */
function minimax(b, me, them, turn, depth) {
  const w = winner(b);
  if (w) return w.mark === 'draw' ? 0 : w.mark === me ? 10 - depth : depth - 10;
  let best = turn === me ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = turn;
    const s = minimax(b, me, them, turn === me ? them : me, depth + 1);
    b[i] = null;
    best = turn === me ? Math.max(best, s) : Math.min(best, s);
  }
  return best;
}

/** Perfect move: never loses. Picks randomly among equally good moves so games vary. */
export function bestMove(board, me, them, rng = Math.random) {
  const b = [...board];
  let bestScore = -Infinity, moves = [];
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = me;
    const s = minimax(b, me, them, them, 1);
    b[i] = null;
    if (s > bestScore) { bestScore = s; moves = [i]; } else if (s === bestScore) moves.push(i);
  }
  return moves.length ? moves[Math.floor(rng() * moves.length)] : -1;
}

/** Medium: always takes a win and blocks, otherwise plays well most of the time. */
export function mediumMove(b, me, them, rng = Math.random) {
  const win = finishing(b, me);
  if (win >= 0) return win;
  const block = finishing(b, them);
  if (block >= 0) return block;
  if (rng() < 0.6) return bestMove(b, me, them, rng);
  const open = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  return open.length ? open[Math.floor(rng() * open.length)] : -1;
}

export function computerMove(level, b, me, them, rng = Math.random) {
  return level === 'hard' ? bestMove(b, me, them, rng) : level === 'medium' ? mediumMove(b, me, them, rng) : easyMove(b, me, them, rng);
}

const BEATS = { rock: 'paper', paper: 'scissors', scissors: 'rock' };

/**
 * Smart rock-paper-scissors: looks at what the player tends to pick after their
 * last pick (and overall), guesses their next move and plays what beats it.
 * Stays a little random so it is never perfectly predictable.
 */
export function smartRps(history, rng = Math.random) {
  const ids = ['rock', 'paper', 'scissors'];
  if (history.length < 3 || rng() < 0.2) return ids[Math.floor(rng() * 3)];
  const last = history[history.length - 1];
  const counts = { rock: 0, paper: 0, scissors: 0 };
  for (let i = 1; i < history.length; i++) if (history[i - 1] === last) counts[history[i]] += 2;
  for (const h of history.slice(-6)) counts[h] += 1;
  const guess = ids.reduce((a, b) => (counts[b] > counts[a] ? b : a));
  return BEATS[guess];
}
