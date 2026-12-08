// Manual review of a stored check. The engine result is never changed; the
// reviewer's decision and notes are kept beside it as `entry.review`:
//   { status, updatedAt, log: [{ id, at, author, from, to, note }] }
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

// A decision that sends the content back must say why.
const NOTE_REQUIRED = new Set([REVIEW_STATUS.NEEDS_REVISION, REVIEW_STATUS.REJECTED]);

/** The review of an entry; checks without one are pending. */
export function reviewOf(entry) {
  const review = entry?.review;
  return {
    status: REVIEW_LABEL[review?.status] ? review.status : REVIEW_STATUS.PENDING,
    updatedAt: review?.updatedAt || null,
    log: Array.isArray(review?.log) ? review.log : [],
  };
}

/** Returns an error message for a review update, or '' when it can be saved. */
export function validateReviewUpdate(entry, { status, note = '' }) {
  const current = reviewOf(entry).status;
  const text = note.trim();
  if (!REVIEW_LABEL[status]) return 'Choose a review status.';
  if (text.length > MAX_NOTE_LENGTH) return `Use ${MAX_NOTE_LENGTH.toLocaleString('en-US')} characters or fewer.`;
  if (status === current && !text) return 'Change the status or write a note.';
  if (status !== current && NOTE_REQUIRED.has(status) && !text) return `Explain what has to change before marking it "${REVIEW_LABEL[status]}".`;
  return '';
}

const makeId = () => `RV-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

/** Returns the entry with the update applied and logged. Validate first. */
export function applyReviewUpdate(entry, { status, note = '', author = '', at = new Date().toISOString() }) {
  const review = reviewOf(entry);
  const item = { id: makeId(), at, author: author.trim() || 'Reviewer', from: review.status, to: status, note: note.trim() };
  return { ...entry, review: { status, updatedAt: at, log: [...review.log, item] } };
}
