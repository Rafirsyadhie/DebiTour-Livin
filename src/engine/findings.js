// Every detector returns findings in this one shape so results from different
// detectors (and later an AI service) can be merged and ranked the same way.

export function makeFinding({
  type,
  severity,
  title,
  matchedText = '',
  reason,
  suggestion = '',
  occurrences = [],
  meta,
}) {
  const sorted = [...occurrences].sort((a, b) => a.start - b.start);
  return {
    type,
    severity,
    title,
    matchedText,
    reason,
    suggestion,
    startIndex: sorted.length ? sorted[0].start : null,
    endIndex: sorted.length ? sorted[0].end : null,
    occurrences: sorted.map(({ start, end }) => ({ start, end })),
    ...(meta ? { meta } : {}),
  };
}

/**
 * Drops occurrences already claimed by an earlier finding of the same rule, so
 * one piece of text is never counted twice (e.g. a word listed both as exact
 * and as partial). Findings left without occurrences are removed, unless they
 * never had a location (missing-content findings).
 */
export function dedupeFindings(findings) {
  const claimed = [];
  const out = [];
  for (const f of findings) {
    if (!f.occurrences.length) {
      out.push(f);
      continue;
    }
    const free = f.occurrences.filter((o) => !claimed.some((c) => o.start < c.end && c.start < o.end));
    if (!free.length) continue;
    claimed.push(...free);
    out.push(
      free.length === f.occurrences.length
        ? f
        : { ...f, occurrences: free, startIndex: free[0].start, endIndex: free[0].end },
    );
  }
  return out;
}
