// Hourly mindfulness moments. Shown inside the app at the top of each hour
// while it is open. (A web app with no server cannot show alerts while it is
// closed, so this works whenever the app is on screen.)
export const DEFAULT_MINDFUL_PREFS = {
  enabled: true, startHour: 8, endHour: 15, weekdaysOnly: true, windowMinutes: 10,
  water: { enabled: true, everyHours: 2 },       // at half past, starting 9:30
  lunch: { enabled: true, time: '12:30' },
  me: { enabled: true, time: '14:30' },          // a moment for herself
  staff: { enabled: true, time: '10:30' },       // notice how the staff are doing
  gapMinutes: 20,                                // never two nudges this close together
};

/** Merge saved prefs over the defaults (one level deep). */
export function nudgePrefs(saved = {}) {
  const d = DEFAULT_MINDFUL_PREFS;
  return { ...d, ...saved, water: { ...d.water, ...saved.water }, lunch: { ...d.lunch, ...saved.lunch }, me: { ...d.me, ...saved.me }, staff: { ...d.staff, ...saved.staff } };
}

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

export const WATER = [
  { title: 'Water break', text: 'Have a few sips of water. Two campuses of talking is thirsty work.' },
  { title: 'Refill time', text: 'Is your water bottle empty? Go fill it. The walk counts as a break too.' },
  { title: 'Hydrate', text: 'A glass of water now beats a headache at 3 PM.' },
  { title: 'Sip, sip', text: 'Drink some water. Your future self will thank you.' },
];
export const LUNCH = [
  { title: 'Lunch time', text: 'Have you eaten? Sit down for at least ten minutes if you can. The emails will wait.' },
  { title: 'Time to eat', text: 'Eat something real, not just coffee and a granola bar from the drawer.' },
  { title: 'Lunch break', text: 'Step away and eat. Every good assistant principal runs on food.' },
];
export const ME = [
  { title: 'A moment for you', text: 'Take five minutes that belong only to you. Close the door, look outside, text someone you love.' },
  { title: 'Just for you', text: 'Pause. What would feel good for the next five minutes? Do that.' },
  { title: 'You time', text: 'Step outside for some fresh air, even for two minutes. The school will still be here.' },
  { title: 'Check in with yourself', text: 'How are you, really? Take a moment and be honest with yourself.' },
];

export const STAFF = [
  { title: 'Check in on your people', text: 'Who on staff seems stretched thin today? A quick hello or "how are you holding up?" goes a long way.' },
  { title: 'Notice the quiet ones', text: 'Look for the signs people do not say out loud: going quiet, skipping lunch, seeming short or tired, staying late every day. A kind word helps.' },
  { title: 'A hallway hello', text: 'On your next walk, stop by one classroom just to say hi, with no agenda. People notice when you notice them.' },
  { title: 'Who needs a lift?', text: 'Is anyone carrying extra this week, like covering classes or handling a tough group? A thank-you or a little help can mean a lot.' },
  { title: 'Read the room', text: 'Body language tells you a lot: crossed arms, a sigh, a forced smile. If something seems off, a gentle "you doing okay?" is enough.' },
];

const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toMin = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
function pick(list, key) { let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return list[h % list.length]; }

/**
 * The one nudge to show now, or null. Pure.
 * state: { shown: { mindful, water, lunch, me }, lastAt (ms), snooze: { type, at (ms) } }
 * Only one nudge at a time, at least gapMinutes apart. Priority: snoozed, lunch, me, water, mindful.
 */
export function dueNudge(now, saved, state = {}) {
  const p = nudgePrefs(saved);
  const shown = state.shown || {};
  const day = now.getDay();
  if (p.weekdaysOnly && (day === 0 || day === 6)) return null;
  const today = dateKey(now);
  const mins = now.getHours() * 60 + now.getMinutes();

  if (state.snooze && now.getTime() >= state.snooze.at) {
    const key = `${today}-snoozed-${state.snooze.at}`;
    if (shown[state.snooze.type] !== key) {
      const list = { lunch: LUNCH, me: ME, staff: STAFF }[state.snooze.type] || WATER;
      return { type: state.snooze.type, key, prompt: pick(list, key) };
    }
  }
  if (state.lastAt && now.getTime() - state.lastAt < p.gapMinutes * 60000) return null;

  if (p.lunch.enabled) {
    const t = toMin(p.lunch.time);
    if (mins >= t && mins < t + 30 && !String(shown.lunch || '').startsWith(today)) return { type: 'lunch', key: today, prompt: pick(LUNCH, today) };
  }
  if (p.me.enabled) {
    const t = toMin(p.me.time);
    if (mins >= t && mins < t + 30 && !String(shown.me || '').startsWith(today)) return { type: 'me', key: today, prompt: pick(ME, today) };
  }
  if (p.staff.enabled) {
    const t = toMin(p.staff.time);
    if (mins >= t && mins < t + 30 && !String(shown.staff || '').startsWith(today)) return { type: 'staff', key: today, prompt: pick(STAFF, today) };
  }
  if (p.water.enabled && p.water.everyHours > 0) {
    const first = Math.max(p.startHour, 9) * 60 + 30;
    const every = p.water.everyHours * 60;
    if (mins >= first && mins <= p.endHour * 60 + 30) {
      const slot = Math.floor((mins - first) / every);
      const at = first + slot * every;
      const key = `${today}-w${slot}`;
      if (mins - at < 15 && shown.water !== key) return { type: 'water', key, prompt: pick(WATER, key) };
    }
  }
  if (p.enabled) {
    const key = mindfulDue(now, p, shown.mindful);
    if (key) return { type: 'mindful', key, prompt: promptFor(key) };
  }
  return null;
}
