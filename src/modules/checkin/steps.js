// Kid-friendly content for the Restorative Check-In (ages about 7–9).
export const COOLDOWNS = [
  { id: 'balloon', emoji: '🎈', title: 'Balloon breaths', how: 'Breathe in slowly through your nose like you are filling a big balloon. Now let the air out slowly through your mouth. Do it 5 times.' },
  { id: 'five', emoji: '👀', title: '5 things', how: 'Look around. Find 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell and 1 you can taste.' },
  { id: 'squeeze', emoji: '✊', title: 'Squeeze and let go', how: 'Squeeze your hands into tight fists. Count to 5. Now let go and wiggle your fingers. Do it 3 times.' },
  { id: 'stretch', emoji: '🙆', title: 'Tall tree stretch', how: 'Stand up and reach your arms up high like tree branches. Sway slowly in the wind. Then reach down to your roots.' },
  { id: 'water', emoji: '💧', title: 'Drink of water', how: 'Take a slow drink of water. Notice how cool it feels.' },
];

export const FEELINGS = [
  ['mad', '😠', 'Mad'], ['sad', '😢', 'Sad'], ['worried', '😟', 'Worried'], ['frustrated', '😤', 'Frustrated'],
  ['embarrassed', '😳', 'Embarrassed'], ['scared', '😨', 'Scared'], ['hurt', '🤕', 'Hurt'], ['okay', '🙂', 'Okay now'],
];

export const OTHER_FEELINGS = [
  ['mad', '😠', 'Mad'], ['sad', '😢', 'Sad'], ['hurt', '🤕', 'Hurt'], ['surprised', '😮', 'Surprised'],
  ['scared', '😨', 'Scared'], ['confused', '😕', 'Confused'], ['notsure', '🤔', 'Not sure'],
];

export const DIFFERENTLY = [
  ['words', 'Use my words to say how I feel'],
  ['space', 'Walk away and take a break'],
  ['adult', 'Ask a grown-up for help'],
  ['turns', 'Take turns or share'],
  ['hands', 'Keep my hands to myself'],
  ['listen', 'Listen to their side'],
];

export const RESETS = [
  ['class', '🏫', 'Go back to class and try again'],
  ['sorry', '🤝', 'Say sorry or make it right'],
  ['quiet', '🧘', 'A few quiet minutes first'],
  ['water', '💧', 'Get a drink of water'],
  ['draw', '🖍️', 'Draw how I feel'],
  ['talk', '💬', 'Talk to a grown-up I trust'],
];

export const STEPS = ['Calm down', 'What happened?', 'How I felt', 'The other person', 'Next time', 'My reset', 'Summary'];

export const label = (list, id) => list.find((x) => x[0] === id)?.slice(-1)[0] || id;
