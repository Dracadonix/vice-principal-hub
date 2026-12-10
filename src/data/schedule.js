// Which bell schedules apply to a campus on a date, including special days.
// Special days sit on top of the normal schedules and never change them.
import { weekdayKey } from './dates.js';
import { schedulesFor } from '../awareness/briefing.js';

export const SPECIAL_TYPES = {
  minimum: 'Minimum day',
  assembly: 'Assembly',
  delay: 'Late start / delay',
  drill: 'Drill',
  event: 'Event',
  noschool: 'No school',
  other: 'Other',
};

export const SCHEDULE_MODES = {
  normal: 'Normal bell schedule',
  wednesday: 'Use the Wednesday (early release) schedule',
  custom: 'Custom times for this day',
  none: 'No school (no bells)',
};

export function specialDaysFor(specialDays, campus, iso) {
  return (specialDays || []).filter((d) => d.date === iso && (d.campus === campus || d.campus === 'shared' || campus === 'both'));
}

/** { special: [...], schedules: [...], noSchool } for a campus and date. */
export function daySchedule(schedules, specialDays, campus, iso) {
  const special = specialDaysFor(specialDays, campus, iso);
  const changer = special.find((d) => d.scheduleMode && d.scheduleMode !== 'normal');
  if (changer?.scheduleMode === 'none') return { special, schedules: [], noSchool: true };
  if (changer?.scheduleMode === 'custom' && changer.periods?.length) {
    return { special, schedules: [{ id: `special-${changer.id}`, campus, name: changer.title || 'Special schedule', periods: changer.periods, isSpecial: true }] };
  }
  const key = changer?.scheduleMode === 'wednesday' ? 'wed' : weekdayKey(iso);
  return { special, schedules: schedulesFor(schedules, campus, key) };
}
