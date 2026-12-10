// A Little Perspective: built-in messages. Each id is permanent so
// favorites and history keep working when messages are added later.
export const CATEGORIES = {
  encouragement: 'Encouragement',
  education: 'Education',
  leadership: 'Leadership',
  gratitude: 'Gratitude',
  humor: 'Humor',
  appreciation: 'Personal appreciation',
};

export const MESSAGES = [
  // Encouragement
  { id: 'enc-01', category: 'encouragement', text: 'You do not have to finish everything today. You only have to keep the important things moving.' },
  { id: 'enc-02', category: 'encouragement', text: 'A hard morning is not a hard day. Lunch is a fresh start, and so is 1:15.' },
  { id: 'enc-03', category: 'encouragement', text: 'Some days the win is that everyone went home safe and someone felt heard. That counts.' },
  { id: 'enc-04', category: 'encouragement', text: 'The list will still be there after you drink your coffee while it is warm.' },
  { id: 'enc-05', category: 'encouragement', text: 'You have handled harder Tuesdays than this one.' },
  { id: 'enc-06', category: 'encouragement', text: 'Progress on a school campus is rarely loud. Look for the quiet improvements.' },
  { id: 'enc-07', category: 'encouragement', text: 'It is fine to close the door for ten minutes and think. Thinking is part of the job.' },
  { id: 'enc-08', category: 'encouragement', text: 'If today goes sideways, tomorrow still gets a clean bell schedule.' },
  { id: 'enc-09', category: 'encouragement', text: 'Being steady is a gift to everyone around you, even when nobody says so.' },
  { id: 'enc-10', category: 'encouragement', text: 'Two campuses, one of you. Be as patient with yourself as you are with a second grader learning to tie a shoe.' },

  // Education
  { id: 'edu-01', category: 'education', text: 'Somewhere in your building right now, a kid is understanding something for the first time.' },
  { id: 'edu-02', category: 'education', text: 'Children remember how an adult made them feel long after they forget the worksheet.' },
  { id: 'edu-03', category: 'education', text: 'A good routine is invisible. You only notice it when it is missing.' },
  { id: 'edu-04', category: 'education', text: 'Behavior is communication. Some kids are just using very loud sentences.' },
  { id: 'edu-05', category: 'education', text: 'Every classroom you walk into is someone\'s whole world for six hours.' },
  { id: 'edu-06', category: 'education', text: 'The best lesson plan still loses to a dog walking past the window. Plan anyway.' },
  { id: 'edu-07', category: 'education', text: 'A child who is calm can learn. Helping them get calm is teaching too.' },
  { id: 'edu-08', category: 'education', text: 'Small schools have long memories. The kindness you show today becomes part of the school\'s story.' },
  { id: 'edu-09', category: 'education', text: 'Reading levels go up one page at a time. So does trust.' },
  { id: 'edu-10', category: 'education', text: 'The teachers you support today are teaching hundreds of children over their careers. That multiplies.' },

  // Leadership
  { id: 'lead-01', category: 'leadership', text: 'People rarely remember the memo. They remember whether you showed up.' },
  { id: 'lead-02', category: 'leadership', text: 'Clear is kind. A short, honest answer beats a long, vague one.' },
  { id: 'lead-03', category: 'leadership', text: 'You do not need to have every answer. Knowing who to ask is leadership too.' },
  { id: 'lead-04', category: 'leadership', text: 'Notice one thing a teacher is doing well today and tell them specifically.' },
  { id: 'lead-05', category: 'leadership', text: 'Calm is contagious. So is panic. You get to choose which one walks down the hallway.' },
  { id: 'lead-06', category: 'leadership', text: 'Following up is a quiet superpower. Most people forget to.' },
  { id: 'lead-07', category: 'leadership', text: 'Listening fully for two minutes can save an hour of fixing later.' },
  { id: 'lead-08', category: 'leadership', text: 'Consistency builds trust faster than charisma ever will.' },
  { id: 'lead-09', category: 'leadership', text: 'A "not yet" is a perfectly good answer to a big decision.' },
  { id: 'lead-10', category: 'leadership', text: 'The tone of a school is set in its hallways, one greeting at a time.' },

  // Gratitude
  { id: 'grat-01', category: 'gratitude', text: 'Think of one custodian, cook, or office staffer who made today easier. They noticed you, too.' },
  { id: 'grat-02', category: 'gratitude', text: 'The drive up the mountain is long, but the view is not bad for a commute.' },
  { id: 'grat-03', category: 'gratitude', text: 'Somebody laughed at school today because the place felt safe enough to laugh in.' },
  { id: 'grat-04', category: 'gratitude', text: 'Small schools mean you know names. That is rare, and it is worth something.' },
  { id: 'grat-05', category: 'gratitude', text: 'A thank-you note takes two minutes and gets kept for years. Maybe write one today.' },
  { id: 'grat-06', category: 'gratitude', text: 'Every substitute who said yes this week deserves a small parade.' },
  { id: 'grat-07', category: 'gratitude', text: 'The parent who said "thank you" at pickup meant it more than they could say.' },
  { id: 'grat-08', category: 'gratitude', text: 'Good teammates are the reason hard weeks stay survivable.' },
  { id: 'grat-09', category: 'gratitude', text: 'Here is to the people who refill the paper in the copier without being asked.' },
  { id: 'grat-10', category: 'gratitude', text: 'You got to see a kid be proud of themselves this week. Not every job includes that.' },

  // Humor
  { id: 'hum-01', category: 'humor', text: 'Reminder: a student who says "I didn\'t do anything" has, statistically, done something.' },
  { id: 'hum-02', category: 'humor', text: 'Coffee is not a food group, but it is a strong supporting character.' },
  { id: 'hum-03', category: 'humor', text: 'Somewhere a second grader is explaining a three-day-old playground dispute in real time. Godspeed.' },
  { id: 'hum-04', category: 'humor', text: 'Indoor recess: when 24 children discover they have 48 opinions about one board game.' },
  { id: 'hum-05', category: 'humor', text: 'The lost-and-found has more jackets than the store. Nobody knows how.' },
  { id: 'hum-06', category: 'humor', text: 'Today\'s weather forecast: 100% chance of someone asking if it is a minimum day.' },
  { id: 'hum-07', category: 'humor', text: 'Radio etiquette is easy until someone says "copy" while chewing.' },
  { id: 'hum-08', category: 'humor', text: 'A full moon and a windy day at the same time should come with hazard pay.' },
  { id: 'hum-09', category: 'humor', text: 'The copier can sense fear. Approach calmly.' },
  { id: 'hum-10', category: 'humor', text: '"Quick question" has never once been a quick question.' },

  // Personal appreciation
  { id: 'app-01', category: 'appreciation', text: 'You were a teacher first, and it shows in how you talk to kids. Do not lose that.' },
  { id: 'app-02', category: 'appreciation', text: 'Two schools trust you with their hardest moments. That is not a small thing.' },
  { id: 'app-03', category: 'appreciation', text: 'The people who love you are proud of the work you do, even on the days it does not feel like enough.' },
  { id: 'app-04', category: 'appreciation', text: 'You make complicated days look manageable. That takes more skill than people see.' },
  { id: 'app-05', category: 'appreciation', text: 'Somebody built this whole app because they think you are worth it. They are right.' },
  { id: 'app-06', category: 'appreciation', text: 'Your patience has a long reach. Kids you helped years ago are still carrying it.' },
  { id: 'app-07', category: 'appreciation', text: 'You are allowed to be good at your job and also tired. Both are true today.' },
  { id: 'app-08', category: 'appreciation', text: 'The way you show up for others is noticed, at home and at school.' },
  { id: 'app-09', category: 'appreciation', text: 'Happy you exist. That is the whole message.' },
  { id: 'app-10', category: 'appreciation', text: 'Go home on time if you can. The people who love you would like a turn too.' },
];
