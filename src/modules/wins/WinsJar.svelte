<script>
  // A small jar picture that fills with paper slips as wins are added.
  let { count = 0, size = 120 } = $props();
  const COLORS = ['#f4b6a6', '#f7d79b', '#b9dcc2', '#b8cdf0', '#e3c1ea', '#f5c7d6'];
  const shown = $derived(Math.min(count, 36));
  const slips = $derived(Array.from({ length: shown }, (_, i) => {
    const row = Math.floor(i / 6), col = i % 6;
    return { x: 22 + col * 13 + (row % 2) * 5, y: 112 - row * 11, r: ((i * 37) % 40) - 20, c: COLORS[i % COLORS.length] };
  }));
</script>

<svg width={size} height={size * 1.15} viewBox="0 0 120 138" role="img" aria-label="Wins jar with {count} win{count === 1 ? '' : 's'}">
  <rect x="34" y="6" width="52" height="12" rx="4" fill="var(--accent)" opacity="0.85" />
  <path d="M30 20h60c4 0 6 3 6 7v8c10 6 14 14 14 26v58c0 9-6 15-15 15H25c-9 0-15-6-15-15V61c0-12 4-20 14-26v-8c0-4 2-7 6-7z" fill="color-mix(in srgb, var(--accent-soft) 45%, white)" stroke="var(--accent)" stroke-width="2.5" />
  {#each slips as s}
    <rect x={s.x - 6} y={s.y - 4} width="12" height="8" rx="2" fill={s.c} transform="rotate({s.r} {s.x} {s.y})" />
  {/each}
  <path d="M22 52c0-6 3-10 8-13" stroke="white" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.8" />
</svg>
