import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { RELEASES, VERSION } from '../../src/app/releases.js';
import { serial } from '../../src/data/repo.js';
import { MESSAGES } from '../../src/modules/perspective/messages.js';
import { GRACE_QUOTES } from '../../src/dashboard/graceQuotes.js';

describe('release notes stay in step', () => {
  it('package.json, the What\'s new page and CHANGELOG.md all name the same latest version', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(VERSION).toBe(pkg.version);
    expect(RELEASES[0].version).toBe(pkg.version);
    const changelog = readFileSync('CHANGELOG.md', 'utf8');
    expect(changelog.match(/^## (\S+)/m)[1]).toBe(pkg.version);
    for (const r of RELEASES) expect(changelog).toContain(`## ${r.version} `);
  });
});

describe('older-device fallbacks', () => {
  it('builds a valid random id and a deep copy without the modern functions', async () => {
    const realUUID = crypto.randomUUID, realClone = globalThis.structuredClone;
    try {
      Object.defineProperty(crypto, 'randomUUID', { value: undefined, configurable: true, writable: true });
      globalThis.structuredClone = undefined;
      await import('../../src/polyfills.js');
      expect(crypto.randomUUID()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(crypto.randomUUID()).not.toBe(crypto.randomUUID());
      const a = { x: [1, { y: 2 }] }, b = structuredClone(a);
      expect(b).toEqual(a); expect(b.x).not.toBe(a.x);
    } finally {
      Object.defineProperty(crypto, 'randomUUID', { value: realUUID, configurable: true, writable: true });
      globalThis.structuredClone = realClone;
    }
  });
});

describe('saves to the same record wait their turn', () => {
  it('runs queued work in order even when the first is slower', async () => {
    const order = [];
    const slow = serial('t:1', () => new Promise((r) => setTimeout(() => { order.push('first'); r(); }, 30)));
    const fast = serial('t:1', async () => { order.push('second'); });
    const other = serial('t:2', async () => { order.push('other record'); });
    await Promise.all([slow, fast, other]);
    expect(order).toEqual(['other record', 'first', 'second']);
  });
  it('a failed save does not block the next one', async () => {
    const bad = serial('t:3', async () => { throw new Error('nope'); });
    await expect(bad).rejects.toThrow('nope');
    await expect(serial('t:3', async () => 'ok')).resolves.toBe('ok');
  });
});

// Famous quotes that are usually credited to the wrong person.
const MISATTRIBUTIONS = [
  [/fighting a hard battle/i, /plato|philo/i],
  [/be the change/i, /gandhi/i],
  [/insanity/i, /einstein/i],
  [/what you think,? you become|what we think,? we become/i, /buddha/i],
  [/journey of a thousand miles/i, /confucius/i],
  [/when the student is ready/i, /buddha|laozi|lao tzu/i],
  [/it does not matter how slowly you go/i, /^confucius/i],
  [/everything has beauty/i, /confucius/i],
  [/well-behaved women/i, /eleanor|monroe/i],
  [/do one thing every day that scares you/i, /eleanor/i],
  [/twenty years from now you will be more disappointed/i, /twain/i],
  [/the only thing necessary for the triumph of evil/i, /burke/i],
  [/happiness is not something ready made/i, /aristotle/i],
  [/we are what we repeatedly do/i, /aristotle/i],
  [/no one can make you feel inferior/i, /^eleanor/i],
  [/fall seven times,? stand up eight/i, /confucius|buddha/i],
];

describe('quotes are honestly sourced', () => {
  const all = [...MESSAGES.filter((m) => m.source), ...GRACE_QUOTES.filter((q) => q.source)];
  it('has quotes to check', () => expect(all.length).toBeGreaterThan(40));
  it('never uses a well-known misattribution', () => {
    for (const q of all) for (const [text, who] of MISATTRIBUTIONS) {
      if (text.test(q.text)) expect(q.source, `"${q.text}"`).not.toMatch(who);
    }
  });
  it('every named author is cited with a work, or marked as a proverb, saying or paraphrase', () => {
    for (const q of all) {
      const ok = /\d|,|proverb|saying|idea|ideal|art of|adapted|paraphrased|fragment|from the|"/i.test(q.source);
      expect(ok, q.source).toBe(true);
    }
  });
  it('keeps the Meditations 2.1 morning reminder', () => {
    expect(GRACE_QUOTES.some((q) => /Meditations 2\.1/.test(q.source))).toBe(true);
  });
});
