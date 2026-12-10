// Starter checklists. These are generic reminders only. Her school's
// official safety plan always wins, and she should edit these to match it.
const s = (...steps) => steps.map((text, i) => ({ id: `s${i + 1}`, text }));

export const STARTER_RUNBOOKS = [
  { kind: 'fire', title: 'Fire drill', steps: s(
    'Confirm the drill time with the office and any staff who need a heads-up',
    'Grab the radio, emergency clipboard and any sign-out sheets',
    'Alarm or announcement starts the drill',
    'Check that classes leave by their posted routes',
    'Sweep restrooms and shared spaces on the way out, if that is your assignment',
    'Collect attendance status from each teacher at the assembly area',
    'Note any students or staff not accounted for and report to the lead',
    'Give the all-clear when directed and note the total time',
  ) },
  { kind: 'earthquake', title: 'Earthquake drill', steps: s(
    'Announce the drill: Drop, Cover and Hold On',
    'Watch that students get under desks or tables and hold on',
    'Count the shaking time (often about 60 seconds)',
    'When shaking ends, evacuate by posted routes if the plan calls for it',
    'Collect attendance status at the assembly area',
    'Note hazards or problems you noticed for follow-up',
  ) },
  { kind: 'lockdown', title: 'Lockdown drill', steps: s(
    'Confirm the drill plan and wording with the office',
    'Announcement starts the lockdown',
    'Check doors are locked, lights are off and students are out of sight (as your plan says)',
    'Walk the hallways and check that doors are locked',
    'Note any doors, windows or rooms that need attention',
    'Announce the end of the drill using the agreed wording',
    'Check in with any students who seemed upset',
  ) },
  { kind: 'shelter', title: 'Shelter in place', steps: s(
    'Announcement starts shelter in place',
    'Bring students and staff indoors from outdoor areas',
    'Classes stay in rooms and continue quiet activities',
    'Confirm all outdoor areas are clear',
    'Announce the all-clear when directed',
  ) },
  { kind: 'evacuation', title: 'Off-site evacuation / reunification', steps: s(
    'Confirm the destination and transportation plan with the lead',
    'Grab the emergency clipboard, radio and student release forms',
    'Classes leave by assigned routes to the assembly area',
    'Collect attendance status from each teacher',
    'Set up the release area following the reunification plan',
    'Note timing and anything to improve',
  ) },
];
