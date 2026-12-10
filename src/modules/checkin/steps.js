// Restorative Check-In content for every age at a TK–8 school.
// Each age band has its own wording, choices and calm-down ideas.

const C = {
  balloon: { id: 'balloon', emoji: '🎈', title: 'Balloon breaths', how: 'Breathe in slowly like you are filling a big balloon. Now let the air out slowly. Do it 5 times.' },
  bunny: { id: 'bunny', emoji: '🐰', title: 'Bunny breaths', how: 'Three quick sniffs in through your nose like a bunny, then one long breath out. Do it 3 times.' },
  hug: { id: 'hug', emoji: '🤗', title: 'Hug yourself', how: 'Wrap your arms around yourself and squeeze tight. Count to 5 with me. Let go.' },
  starfish: { id: 'starfish', emoji: '⭐', title: 'Starfish hand', how: 'Spread your hand like a starfish. Trace up and down each finger with your other hand. Breathe in going up, out going down.' },
  five: { id: 'five', emoji: '👀', title: '5 things', how: 'Look around. Find 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell and 1 you can taste.' },
  squeeze: { id: 'squeeze', emoji: '✊', title: 'Squeeze and let go', how: 'Squeeze your hands into tight fists. Count to 5. Now let go and wiggle your fingers. Do it 3 times.' },
  stretch: { id: 'stretch', emoji: '🙆', title: 'Tall tree stretch', how: 'Stand up and reach your arms up high like tree branches. Sway slowly. Then reach down to your roots.' },
  water: { id: 'water', emoji: '💧', title: 'Drink of water', how: 'Take a slow drink of water. Notice how cool it feels.' },
  box: { id: 'box', emoji: '🔲', title: 'Box breathing', how: 'Breathe in for 4, hold for 4, breathe out for 4, hold for 4. Go around the box 4 times.' },
  walk: { id: 'walk', emoji: '🚶', title: 'Quiet walk', how: 'Take a slow walk with an adult. No talking needed. Just notice your feet on the ground.' },
  music: { id: 'music', emoji: '🎧', title: 'Reset with music', how: 'Listen to one calm song with headphones, if that is allowed here. Just breathe and listen.' },
  sit: { id: 'sit', emoji: '🪑', title: 'Just sit', how: 'Take a few minutes to sit quietly. No one will ask you questions until you are ready.' },
};

const FEEL = {
  mad: ['mad', '😠', 'Mad'], sad: ['sad', '😢', 'Sad'], scared: ['scared', '😨', 'Scared'], worried: ['worried', '😟', 'Worried'],
  frustrated: ['frustrated', '😤', 'Frustrated'], embarrassed: ['embarrassed', '😳', 'Embarrassed'], hurt: ['hurt', '🤕', 'Hurt'],
  okay: ['okay', '🙂', 'Okay now'], surprised: ['surprised', '😮', 'Surprised'], confused: ['confused', '😕', 'Confused'],
  notsure: ['notsure', '🤔', 'Not sure'], left: ['left', '🥺', 'Left out'], stressed: ['stressed', '😩', 'Stressed'],
  disrespected: ['disrespected', '😒', 'Disrespected'], annoyed: ['annoyed', '🙄', 'Annoyed'], anxious: ['anxious', '😬', 'Anxious'],
  jealous: ['jealous', '😑', 'Jealous'], overwhelmed: ['overwhelmed', '😵', 'Overwhelmed'], guilty: ['guilty', '😔', 'Guilty'],
  calm: ['calm', '😌', 'Calm now'],
};

export const BANDS = {
  tk: {
    label: 'TK–K', ages: 'about 4 to 6',
    intro: "Hi friend. Something happened. That's okay. Let's figure it out together.",
    adultTip: 'Read each question out loud. Let the child point to a picture. Keep it short, about 5 minutes. Type for them.',
    q: {
      calm: "Let's calm our bodies.", calmSub: 'Pick one to try with me.',
      happened: 'What happened?', happenedSub: 'Point to a picture, or tell me.',
      feel: 'How did you feel?', feelSub: 'Point to a face.',
      other: 'How did your friend feel?', otherSub: 'Point to a face.',
      next: 'What can we do next time?', reset: 'What will help you feel better?',
      cheer: 'Thank you for talking with me. You did a great job. ⭐',
    },
    happenedChoices: [['hands', '✋', 'Someone used hands'], ['words', '💬', 'Unkind words'], ['turn', '🔄', "Didn't get a turn"], ['owie', '🩹', 'I got hurt'], ['lost', '🧸', 'Lost something'], ['other', '❓', 'Something else']],
    cooldowns: [C.balloon, C.bunny, C.hug, C.starfish, C.water],
    feelings: [FEEL.mad, FEEL.sad, FEEL.scared, FEEL.hurt, FEEL.okay],
    otherFeelings: [FEEL.mad, FEEL.sad, FEEL.scared, FEEL.hurt, FEEL.notsure],
    differently: [['words', '🗣️ Use my words'], ['adult', '🙋 Get a grown-up'], ['turns', '🔄 Take turns'], ['hands', '🤲 Gentle hands'], ['breathe', '🎈 Take a big breath']],
    resets: [['sorry', '🤝', 'Say sorry'], ['hug', '🤗', 'A hug or high five'], ['water', '💧', 'Drink of water'], ['quiet', '🧸', 'Quiet corner'], ['class', '🏫', 'Back to class'], ['draw', '🖍️', 'Draw a picture']],
    textAnswers: false,
  },
  primary: {
    label: 'Grades 1–3', ages: 'about 6 to 9',
    intro: "Hi friend. Something happened, and that's okay. Let's figure it out together.",
    adultTip: "Let the student point and choose, and type for them if that helps. There are no wrong answers.",
    q: {
      calm: "Let's calm our bodies first.", calmSub: 'Pick one to try.',
      happened: 'What happened?', happenedSub: 'Tell it like a story: first, then, last.',
      feel: 'How were you feeling?', feelSub: 'You can pick more than one.',
      other: 'How might the other person have felt?', otherSub: 'Imagine you are in their shoes.',
      next: 'What could we do differently next time?', reset: 'What would help you reset?',
      cheer: 'Thank you for talking with me. Everybody makes mistakes. What matters is what we do next. ⭐',
    },
    happenedChoices: [['hands', '✋', 'Hands or feet'], ['words', '💬', 'Unkind words'], ['game', '⚽', 'Problem in a game'], ['left', '🥺', 'Left out'], ['rules', '📋', "Didn't follow directions"], ['other', '❓', 'Something else']],
    cooldowns: [C.balloon, C.five, C.squeeze, C.stretch, C.water],
    feelings: [FEEL.mad, FEEL.sad, FEEL.worried, FEEL.frustrated, FEEL.embarrassed, FEEL.scared, FEEL.left, FEEL.okay],
    otherFeelings: [FEEL.mad, FEEL.sad, FEEL.hurt, FEEL.surprised, FEEL.scared, FEEL.confused, FEEL.notsure],
    differently: [['words', 'Use my words to say how I feel'], ['space', 'Walk away and take a break'], ['adult', 'Ask a grown-up for help'], ['turns', 'Take turns or share'], ['hands', 'Keep my hands to myself'], ['listen', 'Listen to their side']],
    resets: [['class', '🏫', 'Go back to class and try again'], ['sorry', '🤝', 'Say sorry or make it right'], ['quiet', '🧘', 'A few quiet minutes first'], ['water', '💧', 'Get a drink of water'], ['draw', '🖍️', 'Draw how I feel'], ['talk', '💬', 'Talk to a grown-up I trust']],
    textAnswers: true,
  },
  upper: {
    label: 'Grades 4–5', ages: 'about 9 to 11',
    intro: "Let's take a few minutes to talk about what happened. You're not in trouble for talking with me.",
    adultTip: 'Let the student type or talk. Give them time to think before each answer.',
    q: {
      calm: 'First, a quick reset.', calmSub: 'Pick one that works for you.',
      happened: 'What happened?', happenedSub: 'Start from the beginning. What happened before, during and after?',
      feel: 'How were you feeling?', feelSub: 'Pick any that fit.',
      other: 'How do you think the other person felt?', otherSub: 'What might it have looked like from their side?',
      next: 'What could you do differently next time?', reset: 'What would help you get back on track?',
      cheer: 'Thanks for being honest with me. That takes courage. Mistakes are how we learn.',
    },
    happenedChoices: [['physical', '✋', 'Something physical'], ['words', '💬', 'Something said'], ['game', '⚽', 'Game or recess'], ['friends', '👥', 'Friend problem'], ['class', '📚', 'In class'], ['other', '❓', 'Something else']],
    cooldowns: [C.box, C.five, C.squeeze, C.stretch, C.water, C.walk],
    feelings: [FEEL.mad, FEEL.sad, FEEL.worried, FEEL.frustrated, FEEL.embarrassed, FEEL.left, FEEL.annoyed, FEEL.jealous, FEEL.calm],
    otherFeelings: [FEEL.mad, FEEL.sad, FEEL.hurt, FEEL.embarrassed, FEEL.surprised, FEEL.confused, FEEL.notsure],
    differently: [['pause', 'Pause before I react'], ['words', 'Say how I feel calmly'], ['space', 'Walk away and take a break'], ['adult', 'Ask an adult for help'], ['listen', 'Listen to their side'], ['include', 'Include others / take turns']],
    resets: [['class', '🏫', 'Go back to class and try again'], ['repair', '🤝', 'Apologize or make it right'], ['quiet', '🧘', 'A few quiet minutes first'], ['water', '💧', 'Water or a short walk'], ['write', '✏️', 'Write or draw it out'], ['talk', '💬', 'Talk to an adult I trust']],
    textAnswers: true,
  },
  ms: {
    label: 'Grades 6–8', ages: 'about 11 to 14',
    intro: "Let's talk through what happened. This is a conversation, not a punishment. I want to hear your side.",
    adultTip: 'Treat this as a conversation. Let the student lead, and avoid lecturing. They can type or talk.',
    q: {
      calm: 'Take a minute to reset.', calmSub: 'Choose whatever helps you think clearly.',
      happened: 'What happened, from your point of view?', happenedSub: 'What led up to it? What were you thinking at the time?',
      feel: 'What were you feeling?', feelSub: 'Pick any that fit. There is no wrong answer.',
      other: 'How might this have affected others?', otherSub: 'Think about the other person, and anyone else involved or watching.',
      next: 'What would you do differently?', reset: 'What do you need to move forward?',
      cheer: 'Thanks for talking this through honestly. Owning what happened is a real strength.',
    },
    happenedChoices: [['physical', '✋', 'Physical conflict'], ['words', '💬', 'Something said'], ['online', '📱', 'Online / phone'], ['friends', '👥', 'Friend or group drama'], ['class', '📚', 'In class'], ['other', '❓', 'Something else']],
    cooldowns: [C.box, C.five, C.walk, C.water, C.music, C.sit],
    feelings: [FEEL.mad, FEEL.frustrated, FEEL.disrespected, FEEL.embarrassed, FEEL.stressed, FEEL.anxious, FEEL.overwhelmed, FEEL.guilty, FEEL.sad, FEEL.calm],
    otherFeelings: [FEEL.mad, FEEL.hurt, FEEL.embarrassed, FEEL.disrespected, FEEL.scared, FEEL.confused, FEEL.notsure],
    differently: [['pause', 'Pause before reacting'], ['walk', 'Walk away from the situation'], ['talk', 'Talk it out directly and calmly'], ['adult', 'Get an adult involved earlier'], ['online', 'Not respond online'], ['perspective', 'Consider their perspective first']],
    resets: [['repair', '🤝', 'Repair it with the other person'], ['class', '🏫', 'Return to class'], ['space', '🧘', 'A few minutes of space first'], ['counselor', '💬', 'Talk with the counselor'], ['plan', '📝', 'Make a plan for next time'], ['adult', '🙋', 'Check in with a trusted adult later']],
    textAnswers: true,
  },
};

export const BAND_ORDER = ['tk', 'primary', 'upper', 'ms'];
export const STEPS = ['Calm down', 'What happened?', 'How I felt', 'The other person', 'Next time', 'My reset', 'Summary'];

export const label = (list, id) => list.find((x) => x[0] === id)?.slice(-1)[0] || id;
export const cleanLabel = (s) => s.replace(/^\p{Extended_Pictographic}️?\s*/u, '');

// Kept for older saved check-ins (all were grades 1–3 wording).
export const COOLDOWNS = BANDS.primary.cooldowns;
export const FEELINGS = BANDS.primary.feelings;
export const OTHER_FEELINGS = BANDS.primary.otherFeelings;
export const DIFFERENTLY = BANDS.primary.differently;
export const RESETS = BANDS.primary.resets;
