import { describe, it, expect } from 'vitest';
import { mindfulDue, promptFor, PROMPTS } from '../../src/modules/mindful/mindful.js';

const at = (s) => new Date(s); // local time
describe('mindful moments', () => {
  it('shows at the top of the hour during school hours on weekdays', () => {
    expect(mindfulDue(at('2026-12-10T09:00:00'), {}, null)).toBe('2026-12-10T09');
    expect(mindfulDue(at('2026-12-10T09:07:00'), {}, null)).toBe('2026-12-10T09');
  });
  it('shows once per hour', () => {
    expect(mindfulDue(at('2026-12-10T09:03:00'), {}, '2026-12-10T09')).toBeNull();
  });
  it('stays quiet mid-hour, outside hours, on weekends, or when turned off', () => {
    expect(mindfulDue(at('2026-12-10T09:30:00'), {}, null)).toBeNull();
    expect(mindfulDue(at('2026-12-10T19:00:00'), {}, null)).toBeNull();
    expect(mindfulDue(at('2026-12-12T10:00:00'), {}, null)).toBeNull();
    expect(mindfulDue(at('2026-12-10T10:00:00'), { enabled: false }, null)).toBeNull();
  });
  it('picks a prompt deterministically', () => {
    expect(promptFor('2026-12-10T09')).toBe(promptFor('2026-12-10T09'));
    expect(PROMPTS).toContain(promptFor('x'));
  });
});
