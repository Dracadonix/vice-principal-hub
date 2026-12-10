// Small fallbacks for older iPhones and iPads. Loaded before anything else.
globalThis.__apaCodeLoaded = true; // read by the start-up safety net in index.html
if (typeof globalThis.structuredClone !== 'function') {
  // Good enough for the plain data this app stores (no Dates, Maps or files).
  globalThis.structuredClone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
}

if (globalThis.crypto && typeof globalThis.crypto.randomUUID !== 'function' && typeof globalThis.crypto.getRandomValues === 'function') {
  globalThis.crypto.randomUUID = function randomUUID() {
    const b = globalThis.crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; // version 4
    b[8] = (b[8] & 0x3f) | 0x80; // variant
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };
}
