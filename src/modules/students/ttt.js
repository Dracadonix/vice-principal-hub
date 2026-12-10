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

const MOVES = ['rock', 'paper', 'scissors'];
const BEATS = { rock: 'paper', paper: 'scissors', scissors: 'rock' };
const shift = (m, k) => MOVES[(MOVES.indexOf(m) + k + 3) % 3];
const rel = (from, to) => (MOVES.indexOf(to) - MOVES.indexOf(from) + 3) % 3; // 0 stay, 1 up, 2 down
const mostCommon = (list) => {
  if (!list.length) return null;
  const c = {};
  let best = null;
  for (let i = 0; i < list.length; i++) { // later items win ties, so it adapts fast
    const k = list[i];
    c[k] = (c[k] || 0) + 1 + i / 100;
    if (best === null || c[k] >= c[best]) best = k;
  }
  return best;
};
const kidResult = (r) => rpsResult(r.you, r.cpu);

/**
 * Ways a kid's next pick can be guessed from what happened so far.
 * Each looks at past rounds ({you, cpu}) and returns a guess or null.
 */
const PREDICTORS = {
  // Picks the same thing a lot lately
  favorite: (h) => mostCommon(h.slice(-6).map((r) => r.you)),
  // After rock they tend to pick...
  after1: (h) => {
    if (h.length < 2) return null;
    const last = h[h.length - 1].you;
    return mostCommon(h.slice(1).filter((_, i) => h[i].you === last).map((r) => r.you));
  },
  // After rock, paper they tend to pick...
  after2: (h) => {
    if (h.length < 3) return null;
    const a = h[h.length - 2].you, b = h[h.length - 1].you;
    const next = [];
    for (let i = 2; i < h.length; i++) if (h[i - 2].you === a && h[i - 1].you === b) next.push(h[i].you);
    return next.length ? mostCommon(next) : null;
  },
  // Steps through in an order (rock, paper, scissors, rock...)
  cycle: (h) => {
    if (h.length < 3) return null;
    const k = h.slice(-5).map((r) => r.you);
    return shift(k[k.length - 1], mostCommon(k.slice(1).map((m, i) => rel(k[i], m))));
  },
  // What they do after winning, losing or tying
  mood: (h) => {
    if (h.length < 3) return null;
    const lastRes = kidResult(h[h.length - 1]);
    const steps = [];
    for (let i = 1; i < h.length; i++) if (kidResult(h[i - 1]) === lastRes) steps.push(rel(h[i - 1].you, h[i].you));
    return steps.length ? shift(h[h.length - 1].you, mostCommon(steps)) : null;
  },
  // Common habit: keep a winner, switch after losing to what would have won
  habit: (h) => {
    if (!h.length) return null;
    const last = h[h.length - 1];
    const res = kidResult(last);
    return res === 'win' ? last.you : res === 'lose' ? BEATS[last.cpu] : shift(last.you, 1);
  },
  // Copies the computer's last pick
  copy: (h) => (h.length ? h[h.length - 1].cpu : null),
};

/** Score every guesser (and "one step ahead" twists of it) on the rounds so far. */
function scoreStrategies(h) {
  const scores = {};
  for (let t = 1; t < h.length; t++) {
    const past = h.slice(0, t);
    for (const [name, fn] of Object.entries(PREDICTORS)) {
      const g = fn(past);
      if (!g) continue;
      for (let k = 0; k < 3; k++) {
        const key = name + k;
        const hit = shift(g, k) === h[t].you;
        scores[key] = (scores[key] || 0) * 0.75 + (hit ? 1 : -0.4);
      }
    }
  }
  return scores;
}

/**
 * Smart rock-paper-scissors. Watches the kid's habits (favorite pick, what
 * they pick next, cycles, what they do after winning or losing, copying the
 * computer), trusts whichever guess has been working lately, and plays what
 * beats it. A little randomness keeps it from being a robot.
 * Returns { move, guess } where guess is what it thought the kid would pick.
 */
export function smartRpsPlay(rounds, rng = Math.random) {
  const random = () => ({ move: MOVES[Math.floor(rng() * 3)], guess: null });
  if (!rounds.length) return { move: 'paper', guess: 'rock' }; // most kids open with rock
  if (rng() < 0.08) return random();
  const scores = scoreStrategies(rounds);
  let bestKey = null;
  for (const k of Object.keys(scores)) if (bestKey === null || scores[k] > scores[bestKey]) bestKey = k;
  let guess;
  if (bestKey && scores[bestKey] > 0) {
    guess = shift(PREDICTORS[bestKey.slice(0, -1)](rounds), Number(bestKey.slice(-1)));
  } else {
    guess = PREDICTORS.habit(rounds);
  }
  return guess ? { move: BEATS[guess], guess } : random();
}

/** Older interface: a list of the kid's picks only. */
export function smartRps(history, rng = Math.random) {
  return smartRpsPlay(history.map((you) => ({ you, cpu: 'rock' })), rng).move;
}
