import { describe, it, expect } from 'vitest';
import { placeholders, fill, mailtoLink } from '../../src/modules/templates/fill.js';
import { STARTER_TEMPLATES } from '../../src/modules/templates/starter.js';

describe('email templates', () => {
  it('finds blanks once each, in order', () => {
    expect(placeholders('Hi [A]', 'Dear [A], [B] and [C]. [B]')).toEqual(['A', 'B', 'C']);
  });
  it('fills only the blanks that have values', () => {
    expect(fill('Hi [A], meet [B]', { A: 'Sam', B: ' ' })).toBe('Hi Sam, meet [B]');
  });
  it('builds a mail link with no recipient', () => {
    expect(mailtoLink('Hi & bye', 'Line 1\nLine 2')).toBe('mailto:?subject=Hi%20%26%20bye&body=Line%201%0ALine%202');
  });
  it('starter templates all have blanks to fill', () => {
    expect(STARTER_TEMPLATES.length).toBeGreaterThanOrEqual(10);
    for (const t of STARTER_TEMPLATES) expect(placeholders(t.subject, t.body).length).toBeGreaterThan(0);
  });
});
