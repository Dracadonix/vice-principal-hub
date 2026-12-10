import { describe, it, expect } from 'vitest';
import { seeded, parseNames, parsePairs, makeGroups, makeBuddies, makeSeating } from '../../src/modules/randomizer/random.js';

const kids = ['Ava', 'Ben', 'Cam', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal', 'Ivy', 'Jo', 'Kai'];
const flat = (gs) => gs.flat().filter(Boolean).sort();

describe('randomizer', () => {
  it('parses lists and pairs', () => {
    expect(parseNames('Ava\nBen, Cam\n\nAva ')).toEqual(['Ava', 'Ben', 'Cam']);
    expect(parsePairs('Ava & Ben\nCam, Dee\nEli and Fay\nlonely')).toEqual([['Ava', 'Ben'], ['Cam', 'Dee'], ['Eli', 'Fay']]);
  });
  it('makes groups that use everyone once, keeping pairs apart', () => {
    for (let s = 1; s < 30; s++) {
      const g = makeGroups(kids, { size: 3 }, [['Ava', 'Ben'], ['Cam', 'Dee']], seeded(s));
      expect(g).toHaveLength(4);
      expect(flat(g)).toEqual([...kids].sort());
      for (const grp of g) { expect(grp.includes('Ava') && grp.includes('Ben')).toBe(false); expect(grp.includes('Cam') && grp.includes('Dee')).toBe(false); }
    }
    expect(makeGroups(kids, { count: 2 }, [], seeded(1))).toHaveLength(2);
  });
  it('pairs buddies with a trio for odd counts and avoids last time', () => {
    const first = makeBuddies(kids, [], [], seeded(3));
    expect(first).toHaveLength(5);
    expect(first.at(-1)).toHaveLength(3);
    expect(flat(first)).toEqual([...kids].sort());
    const second = makeBuddies(kids, [], first, seeded(4));
    const key = (g) => g.slice().sort().join();
    const firstPairs = new Set(first.filter((g) => g.length === 2).map(key));
    expect(second.filter((g) => g.length === 2 && firstPairs.has(key(g)))).toHaveLength(0);
  });
  it('fills a seating chart and leaves empty seats', () => {
    const grid = makeSeating(kids, 3, 4, [['Ava', 'Ben']], seeded(9));
    expect(grid).toHaveLength(3);
    expect(flat(grid)).toEqual([...kids].sort());
    expect(grid.flat().filter((x) => x === null)).toHaveLength(1);
  });
});
