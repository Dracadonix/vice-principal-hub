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
