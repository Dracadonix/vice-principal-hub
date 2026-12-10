<script>
  // On her birthday: a card on Today, and confetti once a year (never with reduced motion).
  import { onMount } from 'svelte';
  let { year } = $props();
  let pieces = $state([]);
  onMount(() => {
    const KEY = 'apa.confettiYear';
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let seen = null;
    try { seen = localStorage.getItem(KEY); } catch {}
    if (calm || seen === String(year)) return;
    try { localStorage.setItem(KEY, String(year)); } catch {}
    const colors = ['#e2a23b', '#d66a7a', '#5c8fd6', '#6aa86f', '#9b7fd1'];
    pieces = Array.from({ length: 80 }, (_, i) => ({ id: i, left: Math.random() * 100, delay: Math.random() * 0.8, dur: 2.4 + Math.random() * 1.6, color: colors[i % colors.length], rot: Math.random() * 360 }));
    setTimeout(() => (pieces = []), 5000);
  });
</script>

<section class="card birthday" aria-labelledby="bday-h">
  <span class="bday-cake" aria-hidden="true">🎂</span>
  <div>
    <h2 id="bday-h">Happy birthday!</h2>
    <p>Today is about you. Leave a little early if you can, and let people be nice to you.</p>
  </div>
</section>
{#if pieces.length}
  <div class="confetti" aria-hidden="true">
    {#each pieces as p (p.id)}<span style="left:{p.left}%; background:{p.color}; animation-delay:{p.delay}s; animation-duration:{p.dur}s; transform: rotate({p.rot}deg)"></span>{/each}
  </div>
{/if}
