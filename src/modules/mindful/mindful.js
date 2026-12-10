// Hourly mindfulness moments. Shown inside the app at the top of each hour
// while it is open. (A web app with no server cannot show alerts while it is
// closed, so this works whenever the app is on screen.)
export const DEFAULT_MINDFUL_PREFS = { enabled: true, startHour: 8, endHour: 15, weekdaysOnly: true, windowMinutes: 10 };

export const PROMPTS = [
  { title: 'Three slow breaths', text: 'In through the nose for four, hold for four, out for six. Three times. That is all.' },
  { title: 'Drop your shoulders', text: 'Notice where your shoulders are. Let them fall an inch. Unclench your jaw while you are at it.' },
  { title: 'Feet on the floor', text: 'Feel both feet on the ground. Notice the floor holding you up. You are here, right now.' },
  { title: 'Five things', text: 'Name five things you can see, four you can hear, three you can touch. Then carry on.' },
  { title: 'Sip of water', text: 'Have a drink of water. Slowly. Your brain is mostly water and it has had a busy hour.' },
  { title: 'One good thing', text: 'What is one good thing that happened in the last hour, however small?' },
  { title: 'Look far away', text: 'Look out a window or down a long hallway for twenty seconds. Let your eyes rest.' },
  { title: 'Hand on heart', text: 'Rest a hand on your chest and take one deep breath. You are doing more than enough.' },
  { title: 'Name the feeling', text: 'How are you feeling right now, in one word? Naming it takes away some of its weight.' },
  { title: 'Stretch', text: 'Stand up, reach both arms overhead, and stretch side to side. Ten seconds.' },
  { title: 'Box breathing', text: 'Breathe in for four, hold for four, out for four, hold for four. Twice around the box.' },
  { title: 'Let one thing go', text: 'Pick one worry that can wait until tomorrow. Set it down for now.' },
  { title: 'Listen', text: 'Close your eyes for fifteen seconds and just listen to the building. What do you hear?' },
  { title: 'Soft face', text: 'Relax your forehead, your eyes and your jaw. Smile a little, even if nobody is looking.' },
  { title: 'Gratitude', text: 'Think of one person at school who made the last hour easier. Silently thank them.' },
  { title: 'Slow walk', text: 'On your next walk down the hallway, go ten percent slower than usual. Notice what you see.' },
  { title: 'Kind word', text: 'Say something kind to the next adult you see. It will help you both.' },
  { title: 'Reset posture', text: 'Sit or stand tall, lengthen your neck, and take one full breath into your belly.' },
  { title: 'Single task', text: 'For the next ten minutes, do just one thing at a time. Everything else can wait in line.' },
  { title: 'Breathe with the clock', text: 'Watch a clock for one full minute and breathe slowly. Sixty seconds of nothing else.' },
];

/** Hour key like "2026-12-10T09" if a moment should show now, else null. Pure. */
export function mindfulDue(now, prefs, lastShownKey) {
  const p = { ...DEFAULT_MINDFUL_PREFS, ...prefs };
  if (!p.enabled) return null;
  const day = now.getDay();
  if (p.weekdaysOnly && (day === 0 || day === 6)) return null;
  const h = now.getHours();
  if (h < p.startHour || h > p.endHour) return null;
  if (now.getMinutes() >= p.windowMinutes) return null;
  const pad = (n) => String(n).padStart(2, '0');
  const key = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(h)}`;
  return key === lastShownKey ? null : key;
}

export function promptFor(key) {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PROMPTS[h % PROMPTS.length];
}
