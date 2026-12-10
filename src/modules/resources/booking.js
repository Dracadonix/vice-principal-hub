// Pure helpers for room, testing-space and cart bookings.
export const KINDS = [['room', 'Rooms'], ['testing', 'Testing spaces'], ['cart', 'Chromebook carts']];

const overlap = (a, b) => a.start < b.end && b.start < a.end;

/** Pairs of bookings for the same thing at overlapping times on the same day. */
export function bookingConflicts(bookings) {
  const out = [];
  const sorted = [...bookings].sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i], b = sorted[j];
      if (a.date !== b.date) break;
      if (a.resourceId === b.resourceId && overlap(a, b)) out.push([a, b]);
    }
  }
  return out;
}

/** Would this booking clash with an existing one? Returns the clash or null. */
export function clashFor(booking, bookings) {
  return bookings.find((b) => b.id !== booking.id && b.resourceId === booking.resourceId && b.date === booking.date && overlap(b, booking)) || null;
}
