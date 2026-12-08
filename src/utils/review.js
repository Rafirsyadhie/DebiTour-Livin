// Manual review of a stored check. The engine result is never changed; the
// reviewer's decision and notes are kept beside it as `entry.review`:
//   { status, updatedAt, findings: { [findingId]: { verdict, note, at, author } },
//     log: [{ id, at, author, from, to, note }                       status change or note
//          | { id, at, author, type: 'finding', findingId, findingTitle, verdict, note }] }
// The log is append-only so every decision stays traceable.

export const REVIEW_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  NEEDS_REVISION: 'needs-revision',
  REJECTED: 'rejected',
};

export const REVIEW_LABEL = {
  [REVIEW_STATUS.PENDING]: 'Pending review',
  [REVIEW_STATUS.APPROVED]: 'Approved',
  [REVIEW_STATUS.NEEDS_REVISION]: 'Needs revision',
  [REVIEW_STATUS.REJECTED]: 'Rejected',
};

export const REVIEW_ORDER = [REVIEW_STATUS.PENDING, REVIEW_STATUS.APPROVED, REVIEW_STATUS.NEEDS_REVISION, REVIEW_STATUS.REJECTED];

export const MAX_NOTE_LENGTH = 1000;

export const FINDING_VERDICT = {
  VALID: 'valid',
  FALSE_POSITIVE: 'false-positive',
};

export const FINDING_VERDICT_LABEL = {
  [FINDING_VERDICT.VALID]: 'Valid',
  [FINDING_VERDICT.FALSE_POSITIVE]: 'False positive',
};

/** The review of an entry; checks without one are pending. */
export function reviewOf(entry) {
  const review = entry?.review;
  return {
    status: REVIEW_LABEL[review?.status] ? review.status : REVIEW_STATUS.PENDING,
    updatedAt: review?.updatedAt || null,
    findings: review?.findings && typeof review.findings === 'object' ? review.findings : {},
    log: Array.isArray(review?.log) ? review.log : [],
  };
}

/**
 * Returns an error message for a review update, or '' when it can be saved.
 * Every update carries a note, so the log always says why.
 */
export function validateReviewUpdate(entry, { status, note = '' }) {
  const text = note.trim();
  if (!REVIEW_LABEL[status]) return 'Choose a review status.';
  if (!text) return 'Write a note.';
  if (text.length > MAX_NOTE_LENGTH) return `Use ${MAX_NOTE_LENGTH.toLocaleString('en-US')} characters or fewer.`;
  return '';
}

const makeId = () => `RV-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

/** Returns the entry with the update applied and logged. Validate first. */
export function applyReviewUpdate(entry, { status, note = '', author = '', at = new Date().toISOString() }) {
  const review = reviewOf(entry);
  const item = { id: makeId(), at, author: author.trim() || 'Reviewer', from: review.status, to: status, note: note.trim() };
  return { ...entry, review: { ...review, status, updatedAt: at, log: [...review.log, item] } };
}

/**
 * Returns an error message for a finding verdict, or '' when it can be saved.
 * Overruling the engine (false positive) needs a reason; a note is optional
 * when the reviewer agrees with it.
 */
export function validateFindingVerdict({ verdict, note = '' }) {
  const text = note.trim();
  if (!FINDING_VERDICT_LABEL[verdict]) return 'Choose Valid or False positive.';
  if (verdict === FINDING_VERDICT.FALSE_POSITIVE && !text) return 'Explain why this finding is not a problem.';
  if (text.length > MAX_NOTE_LENGTH) return `Use ${MAX_NOTE_LENGTH.toLocaleString('en-US')} characters or fewer.`;
  return '';
}

/** Returns the entry with the reviewer's verdict on one finding applied and logged. Validate first. */
export function applyFindingVerdict(entry, { findingId, findingTitle = '', verdict, note = '', author = '', at = new Date().toISOString() }) {
  const review = reviewOf(entry);
  const who = author.trim() || 'Reviewer';
  const text = note.trim();
  const item = { id: makeId(), at, author: who, type: 'finding', findingId, findingTitle, verdict, note: text };
  return {
    ...entry,
    review: {
      ...review,
      updatedAt: at,
      findings: { ...review.findings, [findingId]: { verdict, note: text, at, author: who } },
      log: [...review.log, item],
    },
  };
}

/** How many of the entry's findings the reviewer has assessed. */
export function findingProgress(entry) {
  const { findings } = reviewOf(entry);
  let total = 0;
  let assessed = 0;
  let falsePositive = 0;
  for (const r of entry?.ruleResults || []) {
    for (const f of r.findings || []) {
      total += 1;
      const verdict = findings[f.id]?.verdict;
      if (verdict) assessed += 1;
      if (verdict === FINDING_VERDICT.FALSE_POSITIVE) falsePositive += 1;
    }
  }
  return { total, assessed, falsePositive };
}
