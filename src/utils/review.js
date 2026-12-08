import { STATUS } from '../engine/constants.js';
import { overallStatus } from '../engine/detectionEngine.js';

// Manual review of a stored check. The engine result is never changed; the
// reviewer's decision and notes are kept beside it as `entry.review`:
//   { status, updatedAt, rules: { [ruleId]: { status, note, at, author } },
//     log: [{ id, at, author, from, to, note }                    review status or note
//          | { id, at, author, type: 'rule', ruleId, ruleName, from, to, note }] }  manual rule status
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

// Statuses a reviewer can give a rule by hand, in the order they are offered.
export const RULE_STATUS_ORDER = [STATUS.ISSUE, STATUS.WARNING, STATUS.PASS, STATUS.NA];

/** The review of an entry; checks without one are pending. */
export function reviewOf(entry) {
  const review = entry?.review;
  return {
    status: REVIEW_LABEL[review?.status] ? review.status : REVIEW_STATUS.PENDING,
    updatedAt: review?.updatedAt || null,
    rules: review?.rules && typeof review.rules === 'object' ? review.rules : {},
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

/** The rule's status after review: the reviewer's choice, or the engine's. */
export function finalRuleStatus(entry, rule) {
  return reviewOf(entry).rules[rule.ruleId]?.status || rule.status;
}

/** Rule results with the reviewer's status applied; engineStatus keeps the original. */
export function reviewedRuleResults(entry) {
  const { rules } = reviewOf(entry);
  return (entry?.ruleResults || []).map((r) =>
    rules[r.ruleId] && !r.engineStatus ? { ...r, status: rules[r.ruleId].status, engineStatus: r.status } : r,
  );
}

/**
 * The entry as the app shows it: manual rule statuses applied to ruleResults
 * (each keeps engineStatus), overallStatus and the status counts recomputed,
 * and engineOverallStatus set when the overall changed. Entries without
 * manual statuses are returned unchanged. Storage always keeps the original.
 */
export function reviewedEntry(entry) {
  if (!entry || !Object.keys(reviewOf(entry).rules).length) return entry;
  const ruleResults = reviewedRuleResults(entry);
  const count = (s) => ruleResults.filter((r) => r.status === s).length;
  const overall = overallStatus(ruleResults);
  return {
    ...entry,
    ruleResults,
    overallStatus: overall,
    engineOverallStatus: entry.overallStatus,
    manualRuleCount: ruleResults.filter((r) => r.engineStatus).length,
    summary: {
      ...entry.summary,
      checked: ruleResults.length - count(STATUS.NA),
      pass: count(STATUS.PASS),
      warning: count(STATUS.WARNING),
      issue: count(STATUS.ISSUE),
      na: count(STATUS.NA),
    },
  };
}

/** Overall status after review, by the engine's own aggregation rule. */
export function reviewedOverall(entry) {
  return reviewedEntry(entry).overallStatus;
}

/** Returns an error message for a manual rule status, or '' when it can be saved. */
export function validateRuleStatus(entry, rule, { status, note = '' }) {
  const text = note.trim();
  if (!RULE_STATUS_ORDER.includes(status)) return 'Choose a status.';
  if (status === finalRuleStatus(entry, rule)) return 'Choose a different status.';
  if (!text) return 'Write a note.';
  if (text.length > MAX_NOTE_LENGTH) return `Use ${MAX_NOTE_LENGTH.toLocaleString('en-US')} characters or fewer.`;
  return '';
}

/**
 * Returns the entry with the reviewer's status for one rule applied and
 * logged. Choosing the engine's own status removes the override. Validate first.
 */
export function applyRuleStatus(entry, { ruleId, status, note = '', author = '', at = new Date().toISOString() }) {
  const review = reviewOf(entry);
  const rule = (entry.ruleResults || []).find((r) => r.ruleId === ruleId);
  const engineStatus = rule?.engineStatus ?? rule?.status;
  const who = author.trim() || 'Reviewer';
  const text = note.trim();
  const from = rule ? finalRuleStatus(entry, rule) : review.rules[ruleId]?.status;
  const rules = { ...review.rules };
  if (rule && status === engineStatus) delete rules[ruleId];
  else rules[ruleId] = { status, note: text, at, author: who };
  const item = { id: makeId(), at, author: who, type: 'rule', ruleId, ruleName: rule?.ruleName || ruleId, from, to: status, note: text };
  return { ...entry, review: { ...review, updatedAt: at, rules, log: [...review.log, item] } };
}
