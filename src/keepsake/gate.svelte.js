// The only keepsake code in the main app bundle: a yes/no switch that the
// shell reads. Everything else loads on demand (dynamic import), so while
// the collection is hidden none of its screens are loaded or rendered.
import { liveQuery } from 'dexie';
import { db } from '../data/db.js';

export const gate = $state({ published: false });

let started = false;
export function startGate() {
  if (started) return;
  started = true;
  liveQuery(() => db.keepsakeState.get('publication')).subscribe({
    next: (rec) => { gate.published = rec?.state === 'PUBLISHED'; },
    error: () => { gate.published = false; },
  });
}

// Owner-only admin screen. Not linked anywhere; reached by typing this address.
export const OWNER_PATH = 'keepsake';
