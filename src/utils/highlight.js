// Turns finding occurrences into non-overlapping text segments for highlighting.

/**
 * Splits the text at every finding boundary. Overlapping findings (e.g. a word
 * flagged by two rules) share one mark styled by the most severe of them, so a
 * passage is highlighted once, never stacked.
 */
export function buildSegments(text, ruleResults) {
  const spans = [];
  for (const r of ruleResults) {
    for (const f of r.findings) {
      for (const o of f.occurrences) {
        if (o.end > o.start && o.start >= 0 && o.end <= text.length) spans.push({ start: o.start, end: o.end, severity: f.severity, id: f.id });
      }
    }
  }
  if (!spans.length) return [{ start: 0, end: text.length, ids: [], severity: null }];
  const points = [...new Set([0, text.length, ...spans.flatMap((s) => [s.start, s.end])])].sort((a, b) => a - b);
  const segments = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const cover = spans.filter((s) => s.start <= a && s.end >= b);
    const ids = [...new Set(cover.map((c) => c.id))];
    const severity = cover.some((c) => c.severity === 'ISSUE') ? 'ISSUE' : cover.length ? 'WARNING' : null;
    const prev = segments[segments.length - 1];
    if (prev && prev.severity === severity && prev.ids.join() === ids.join()) prev.end = b;
    else segments.push({ start: a, end: b, ids, severity });
  }
  return segments;
}
