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
