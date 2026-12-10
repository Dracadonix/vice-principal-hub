import { describe, it, expect } from 'vitest';
import { winner, easyMove, rpsResult } from '../../src/modules/students/ttt.js';
import { seeded } from '../../src/modules/randomizer/random.js';
import { JOKES, RIDDLES, WOULD_YOU_RATHER, STARTERS, pickFor, ageGroup } from '../../src/modules/students/content.js';

describe('student corner', () => {
  it('knows tic-tac-toe wins and ties', () => {
    expect(winner(['X', 'X', 'X', null, 'O', 'O', null, null, null]).line).toEqual([0, 1, 2]);
    expect(winner(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']).mark).toBe('draw');
    expect(winner(Array(9).fill(null))).toBeNull();
  });
  it('easy computer always plays a legal move', () => {
    const rng = seeded(5);
    for (let t = 0; t < 200; t++) {
      const b = Array.from({ length: 9 }, () => (rng() < 0.3 ? 'X' : rng() < 0.3 ? 'O' : null));
      const m = easyMove(b, 'O', 'X', rng);
      if (b.some((v) => !v)) expect(b[m]).toBeNull(); else expect(m).toBe(-1);
    }
  });
  it('is beatable: the easy computer does not always block', () => {
    const b = ['X', 'X', null, null, 'O', null, null, null, null];
    const moves = new Set(Array.from({ length: 50 }, (_, i) => easyMove(b, 'O', 'X', seeded(i))));
    expect(moves.size).toBeGreaterThan(1);
  });
  it('scores rock, paper, scissors', () => {
    expect(rpsResult('rock', 'scissors')).toBe('win');
    expect(rpsResult('rock', 'paper')).toBe('lose');
    expect(rpsResult('paper', 'paper')).toBe('tie');
  });
  it('has content for every age group and a stable pick for the day', () => {
    for (const g of ['young', 'older']) for (const l of [JOKES, RIDDLES, WOULD_YOU_RATHER, STARTERS]) expect(l[g].length).toBeGreaterThanOrEqual(8);
    expect(ageGroup('tk')).toBe('young'); expect(ageGroup('ms')).toBe('older');
    expect(pickFor(JOKES.young, '2026-12-10')).toBe(pickFor(JOKES.young, '2026-12-10'));
    expect(pickFor(JOKES.young, '2026-12-10', 1)).not.toBe(pickFor(JOKES.young, '2026-12-10'));
  });
});

import { bestMove, mediumMove, smartRps } from '../../src/modules/students/ttt.js';
describe('smarter games', () => {
  // Play every possible game against the hard computer: it must never lose.
  function explore(board, turn, stats) {
    const w = winner(board);
    if (w) { stats[w.mark === 'O' ? 'cpu' : w.mark === 'X' ? 'kid' : 'draw']++; return; }
    if (turn === 'O') { const b = [...board]; b[bestMove(b, 'O', 'X', () => 0)] = 'O'; explore(b, 'X', stats); return; }
    for (let i = 0; i < 9; i++) if (!board[i]) { const b = [...board]; b[i] = 'X'; explore(b, 'O', stats); }
  }
  it('hard tic-tac-toe never loses, whoever goes first', () => {
    const s1 = { kid: 0, cpu: 0, draw: 0 }; explore(Array(9).fill(null), 'X', s1);
    const s2 = { kid: 0, cpu: 0, draw: 0 }; explore(Array(9).fill(null), 'O', s2);
    expect(s1.kid).toBe(0); expect(s2.kid).toBe(0);
    expect(s1.draw).toBeGreaterThan(0);
  });
  it('medium always takes a win and blocks', () => {
    expect(mediumMove(['O', 'O', null, 'X', 'X', null, null, null, null], 'O', 'X', () => 0.99)).toBe(2);
    expect(mediumMove(['X', 'X', null, null, 'O', null, null, null, null], 'O', 'X', () => 0.99)).toBe(2);
  });
  it('smart rock-paper-scissors catches a kid who always picks rock', () => {
    const rng = seeded(11);
    const picks = Array.from({ length: 30 }, (_, i) => smartRps(Array(i + 3).fill('rock'), rng));
    expect(picks.filter((p) => p === 'paper').length).toBeGreaterThan(20);
  });
});
