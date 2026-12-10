// Evening ideas: cheap, cozy and fun. Shown after work hours.
export const EVENING_REMINDERS = [
  "Work doesn't have to come home with you. It will still be there tomorrow, and so will you, rested.",
  'The school day is over. Whatever is left can wait until morning.',
  "You gave your best today. Tonight belongs to you.",
  'Close the laptop. The emails will keep. Your evening will not.',
  'You are off the clock. Nobody needs a hall pass from you tonight.',
  'Leave the worries in the parking lot. They know where to find you tomorrow.',
];

export const IDEA_GROUPS = {
  cheap: {
    label: 'Cheap and cozy',
    ideas: [
      'Make breakfast for dinner. Pancakes count as self-care.',
      'Take a slow walk around the neighborhood and look at the sky.',
      'Pick a movie you loved as a kid and watch it in your pajamas.',
      'Run a bath, light a candle and do absolutely nothing for twenty minutes.',
      'Borrow a book or audiobook from the library app and start it tonight.',
      'Try a new recipe with whatever is already in the pantry.',
      'Make popcorn and watch the sunset from the porch.',
      'Put on an old playlist and dance in the kitchen.',
      'Start a puzzle and leave it out all week.',
      'Write down three good things from today. Maybe add one to your wins jar.',
      'Make hot cocoa or tea and call someone you have not talked to in a while.',
      'Do a ten-minute stretch or yoga video, then go to bed early.',
      'Look through old photos and pick a favorite to print.',
      'Bake cookies from scratch. Share them or don\'t.',
    ],
  },
  friends: {
    label: 'Fun with friends',
    ideas: [
      'Host a potluck. Everyone brings one dish, nobody does all the work.',
      'Game night: cards, a board game, or a silly party game.',
      'Meet a friend for a walk and coffee instead of a pricey dinner.',
      'Find a free concert, farmers market or community event nearby.',
      'Have a movie night where everyone brings a snack.',
      'Try a trivia night at a local spot.',
      'Plan a picnic for the weekend, even if it is in the backyard.',
      'Do a cooking night: pick one recipe and make it together.',
      'Start a tiny book club, two or three people is plenty.',
      'Go stargazing somewhere dark with blankets and a thermos.',
      'Have a craft night: painting, cards, or whatever is in the closet.',
      'Call or video chat with a faraway friend while you both make dinner.',
      'Visit a local park or trail and bring snacks.',
      'Have a karaoke night in the living room.',
    ],
  },
  you: {
    label: 'Just for you',
    ideas: [
      'Turn your phone on Do Not Disturb for an hour.',
      'Read something that has nothing to do with school.',
      'Do something creative: doodle, journal, garden or knit.',
      'Watch one episode of a show you love, guilt-free.',
      'Go to bed thirty minutes earlier than usual.',
      'Sit outside for ten minutes and just listen.',
      'Make a cup of something warm and sit somewhere comfy.',
      'Write a short note to yourself about what went right today.',
      'Do a face mask or a long shower and wear your softest clothes.',
      'Plan something small to look forward to this weekend.',
      'Listen to a podcast or audiobook just for fun.',
      'Tidy one small space for five minutes, then stop. That is enough.',
    ],
  },
};

/** One idea per group. Different each time `seed` changes. */
export function pickIdeas(seed, offsets = {}) {
  const out = {};
  let i = 0;
  for (const [k, g] of Object.entries(IDEA_GROUPS)) {
    out[k] = g.ideas[(seed + i * 7 + (offsets[k] || 0)) % g.ideas.length];
    i++;
  }
  return out;
}

export function isEvening(nowMin, startHour) {
  return startHour > 0 && nowMin >= startHour * 60;
}
