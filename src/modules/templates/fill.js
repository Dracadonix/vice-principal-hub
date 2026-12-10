// Fill-in-the-blank helpers. Pure.
/** The [Placeholders] in a template, in order, without repeats. */
export function placeholders(...texts) {
  const seen = [];
  for (const t of texts) for (const m of (t || '').matchAll(/\[([^\]\n]{1,60})\]/g)) if (!seen.includes(m[1])) seen.push(m[1]);
  return seen;
}
/** Replace each [Placeholder] that has a value; leave blank ones visible. */
export function fill(text, values) {
  return (text || '').replace(/\[([^\]\n]{1,60})\]/g, (all, k) => (values[k] && values[k].trim() ? values[k].trim() : all));
}
export function mailtoLink(subject, body) {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
