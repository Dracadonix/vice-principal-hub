// Group, seating and buddy helpers. Pure; pass `rng` for repeatable tests.

/** Seeded random numbers (mulberry32). */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Names from pasted text: one per line or comma-separated, trimmed, no blanks or repeats. */
export function parseNames(text) {
  return [...new Set((text || '').split(/[\n,]+/).map((s) => s.trim()).filter(Boolean))];
}

/** "A & B" or "A, B" per line -> [['A','B'], ...] */
export function parsePairs(text) {
  return (text || '').split('\n').map((l) => l.split(/\s*(?:&|,|\+|\/| and )\s*/i).map((s) => s.trim()).filter(Boolean)).filter((p) => p.length === 2);
}

const pairKey = (a, b) => [a, b].sort().join('\u0000');

function badCount(groups, apart) {
  const set = new Set(apart.map(([a, b]) => pairKey(a, b)));
  let n = 0;
  for (const g of groups) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (set.has(pairKey(g[i], g[j]))) n++;
  return n;
}

/** Split into groups. opts: { size } or { count }. Tries to keep `apart` pairs in different groups. */
export function makeGroups(names, opts, apart = [], rng = Math.random) {
  if (!names.length) return [];
  const count = opts.count ? Math.max(1, Math.min(opts.count, names.length)) : Math.max(1, Math.round(names.length / Math.max(1, opts.size || 4)));
  let best = null, bestBad = Infinity;
  for (let t = 0; t < 300 && bestBad > 0; t++) {
    const s = shuffle(names, rng);
    const groups = Array.from({ length: count }, () => []);
    s.forEach((n, i) => groups[i % count].push(n));
    const bad = badCount(groups, apart);
    if (bad < bestBad) { best = groups; bestBad = bad; }
  }
  return best;
}

/** Buddy pairs (a trio if the count is odd). Avoids `apart` pairs and, when possible, last time's pairs. */
export function makeBuddies(names, apart = [], previous = [], rng = Math.random) {
  if (names.length < 2) return names.length ? [names] : [];
  const prev = new Set(previous.flatMap((g) => g.flatMap((a, i) => g.slice(i + 1).map((b) => pairKey(a, b)))));
  let best = null, bestScore = Infinity;
  for (let t = 0; t < 400 && bestScore > 0; t++) {
    const s = shuffle(names, rng);
    const pairs = [];
    for (let i = 0; i + 1 < s.length; i += 2) pairs.push([s[i], s[i + 1]]);
    if (s.length % 2) pairs[pairs.length - 1].push(s[s.length - 1]);
    let repeats = 0;
    for (const g of pairs) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (prev.has(pairKey(g[i], g[j]))) repeats++;
    const score = badCount(pairs, apart) * 100 + repeats;
    if (score < bestScore) { best = pairs; bestScore = score; }
  }
  return best;
}

/** Seating chart: rows x cols grid, shuffled. Empty seats are null. Keeps `apart` pairs from sitting side by side when possible. */
export function makeSeating(names, rows, cols, apart = [], rng = Math.random) {
  const seats = rows * cols;
  const set = new Set(apart.map(([a, b]) => pairKey(a, b)));
  let best = null, bestBad = Infinity;
  for (let t = 0; t < 300 && bestBad > 0; t++) {
    const s = shuffle(names, rng).slice(0, seats);
    while (s.length < seats) s.push(null);
    const grid = Array.from({ length: rows }, (_, r) => s.slice(r * cols, r * cols + cols));
    let bad = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const n = grid[r][c]; if (!n) continue;
      if (c + 1 < cols && grid[r][c + 1] && set.has(pairKey(n, grid[r][c + 1]))) bad++;
      if (r + 1 < rows && grid[r + 1][c] && set.has(pairKey(n, grid[r + 1][c]))) bad++;
    }
    if (bad < bestBad) { best = grid; bestBad = bad; }
  }
  return best;
}
