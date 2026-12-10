// Focus timer state lives on the device (localStorage) as an end time, so it
// keeps counting while she switches screens, and is right even if the
// browser pauses the page.
const KEY = 'apa.focus';

export function loadFocus() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}
export function saveFocus(f) {
  try { f ? localStorage.setItem(KEY, JSON.stringify(f)) : localStorage.removeItem(KEY); } catch { /* blocked */ }
}

/** Seconds left: running timers count from their end time, paused ones keep their remainder. */
export function secondsLeft(f, now = Date.now()) {
  if (!f) return 0;
  if (f.pausedLeft != null) return f.pausedLeft;
  return Math.max(0, Math.ceil((f.endAt - now) / 1000));
}

export function clock(sec) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

/** A soft two-note chime made on the device (no sound files, no network). */
export function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [[523.25, 0], [659.25, 0.35]].forEach(([freq, at]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + at + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 1.6);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + 1.7);
    });
    setTimeout(() => ctx.close?.(), 2500);
  } catch { /* sound is optional */ }
}
