// A small daily journal prompt for the Day Reset. Same prompt all day; "Another one" moves along.
export const PROMPTS = [
  'What made you smile today, even for a second?',
  'Who helped you today, and did they know it?',
  'What is one thing you handled better than you would have a year ago?',
  'What can wait until tomorrow without anything going wrong?',
  'Which kid crossed your mind today, and why?',
  'What would you tell a brand-new assistant principal about today?',
  'What did you let go of today?',
  'Where did you feel most like yourself today?',
  'What is one small thing you want to remember from this week?',
  'What conversation went better than you expected?',
  'What are you carrying that isn\'t yours to carry?',
  'If today had a title, what would it be?',
  'What did you learn about someone on your staff today?',
  'What is something you are looking forward to this weekend?',
  'What is one kind thing you saw a student do?',
  'What drained you today, and what filled you back up?',
  'Who could use a thank-you note from you this week?',
  'What went right that nobody noticed?',
  'What would make tomorrow ten percent easier?',
  'What are you proud of that you haven\'t said out loud?',
  'What did you do today that only you could have done?',
  'When did you laugh today?',
  'What is one thing you want to do just for you tonight?',
  'What question are you still chewing on?',
  'What did a teacher do today that impressed you?',
  'What boundary helped you today, or would have?',
  'What would the teacher version of you think of today?',
  'What is something you noticed on a walk across campus?',
  'What is one worry you can write down and leave here?',
  'What does "good enough" look like for tomorrow?',
];

function hash(s) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function promptFor(date, shift = 0) {
  return PROMPTS[(hash(date) + shift) % PROMPTS.length];
}
