// Starter email templates. Words in [brackets] become fill-in boxes.
export const AUDIENCES = [['parent', 'Families'], ['teacher', 'Teachers'], ['staff', 'All staff'], ['other', 'Other']];

export const STARTER_TEMPLATES = [
  { audience: 'parent', title: 'Positive note home', subject: 'Some good news about [Student first name]',
    body: `Hello [Parent name],

I wanted to share some good news. Today [Student first name] [What they did well]. It was great to see, and I thought you would like to know.

Please tell [Student first name] I said keep it up!

Warmly,
[Your name]
Assistant Principal` },
  { audience: 'parent', title: 'Quick check-in after a hard moment', subject: 'Checking in about [Student first name]',
    body: `Hello [Parent name],

I wanted to let you know that [Student first name] had a tough moment today during [When]. We talked it through together, and [Student first name] [How it was resolved].

I'd be happy to talk more if you have any questions. You can reach me at [Phone or best time].

Thank you for your partnership,
[Your name]
Assistant Principal` },
  { audience: 'parent', title: 'Meeting request', subject: 'Could we find a time to meet?',
    body: `Hello [Parent name],

I'd love to find a time to meet and talk about how things are going for [Student first name]. Would [Day and time] work for you? If not, please let me know a few times that are better.

We can meet [In person / by phone].

Thank you,
[Your name]
Assistant Principal` },
  { audience: 'parent', title: 'Thank you to a family', subject: 'Thank you!',
    body: `Hello [Parent name],

Thank you so much for [What they did]. It made a real difference for our school, and we are grateful.

With appreciation,
[Your name]
Assistant Principal` },
  { audience: 'teacher', title: 'Walkthrough follow-up', subject: 'Thanks for having me in your classroom',
    body: `Hi [Teacher name],

Thank you for letting me visit [Class or room] on [Date]. A few things that stood out:

- [Something that went well]
- [Another strength]

One idea to think about: [Follow-up idea]. I'm happy to talk it through whenever works for you.

Thanks for all you do,
[Your name]` },
  { audience: 'teacher', title: 'Thank you to a teacher', subject: 'Thank you',
    body: `Hi [Teacher name],

I just wanted to say thank you for [What they did]. It did not go unnoticed, and it made a difference for [Who it helped].

Gratefully,
[Your name]` },
  { audience: 'teacher', title: 'Coverage request', subject: 'Coverage on [Date]',
    body: `Hi [Teacher name],

Would you be able to cover [Class or duty] on [Date] from [Time]? [Extra details]

Please let me know if that works. Thank you so much for helping out.

[Your name]` },
  { audience: 'staff', title: 'Staff reminder', subject: 'Reminder: [Topic]',
    body: `Hi everyone,

A quick reminder about [Topic] on [Date and time]. [Details]

Thank you, and let me know if you have any questions.

[Your name]` },
  { audience: 'staff', title: 'Drill heads-up', subject: '[Drill type] drill on [Date]',
    body: `Hi team,

We will have a [Drill type] drill on [Date] at about [Time]. Please review your procedures and make sure your emergency folder is ready.

Thank you for helping keep everyone safe,
[Your name]` },
  { audience: 'staff', title: 'Shout-out to the staff', subject: 'Thank you, team',
    body: `Hi everyone,

I want to give a shout-out to [Who] for [What they did]. Moments like this are what make our school a great place for kids.

Thank you all for everything you do.

[Your name]` },
];
