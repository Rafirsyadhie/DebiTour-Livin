import test from 'node:test';
import assert from 'node:assert/strict';
import { FINDING_VERDICT, REVIEW_STATUS, applyFindingVerdict, applyReviewUpdate, findingProgress, reviewOf, validateFindingVerdict, validateReviewUpdate } from './review.js';

const entry = { id: 'CHK-1', overallStatus: 'ISSUE' };

test('a check without a review is pending with an empty log', () => {
  assert.deepEqual(reviewOf(entry), { status: REVIEW_STATUS.PENDING, updatedAt: null, findings: {}, log: [] });
  assert.equal(reviewOf({ review: { status: 'nonsense' } }).status, REVIEW_STATUS.PENDING);
});

test('an update changes the status, logs who and why, and leaves the engine result alone', () => {
  const next = applyReviewUpdate(entry, { status: REVIEW_STATUS.NEEDS_REVISION, note: ' Tambahkan disclaimer OJK. ', author: 'Rafi', at: '2026-12-08T03:00:00.000Z' });
  assert.equal(next.overallStatus, 'ISSUE');
  assert.equal(next.review.status, REVIEW_STATUS.NEEDS_REVISION);
  assert.equal(next.review.updatedAt, '2026-12-08T03:00:00.000Z');
  assert.equal(next.review.log.length, 1);
  assert.deepEqual({ ...next.review.log[0], id: undefined }, {
    id: undefined, at: '2026-12-08T03:00:00.000Z', author: 'Rafi', from: 'pending', to: 'needs-revision', note: 'Tambahkan disclaimer OJK.',
  });
  const later = applyReviewUpdate(next, { status: REVIEW_STATUS.APPROVED, note: 'OK', author: '' });
  assert.equal(later.review.log.length, 2, 'earlier notes are kept');
  assert.equal(later.review.log[1].author, 'Reviewer');
});

test('every update needs a note', () => {
  assert.match(validateReviewUpdate(entry, { status: REVIEW_STATUS.PENDING, note: '  ' }), /Write a note/);
  assert.match(validateReviewUpdate(entry, { status: REVIEW_STATUS.APPROVED }), /Write a note/);
  assert.equal(validateReviewUpdate(entry, { status: REVIEW_STATUS.PENDING, note: 'Sudah dicek manual, visual OK.' }), '');
  assert.equal(validateReviewUpdate(entry, { status: REVIEW_STATUS.REJECTED, note: 'Klaim tidak didukung data.' }), '');
  assert.match(validateReviewUpdate(entry, { status: 'done' }), /Choose a review status/);
  assert.match(validateReviewUpdate(entry, { status: REVIEW_STATUS.APPROVED, note: 'x'.repeat(1001) }), /1,000 characters/);
});

const checked = {
  id: 'CHK-2',
  ruleResults: [
    { ruleId: 'RULE-002', findings: [{ id: 'RULE-002-F1', title: 'Disclaimer tidak lengkap' }] },
    { ruleId: 'RULE-005', findings: [{ id: 'RULE-005-F1' }, { id: 'RULE-005-F2' }] },
    { ruleId: 'RULE-001', findings: [] },
  ],
};

test('a false positive needs a reason; agreeing with the engine does not', () => {
  assert.equal(validateFindingVerdict({ verdict: FINDING_VERDICT.VALID }), '');
  assert.match(validateFindingVerdict({ verdict: FINDING_VERDICT.FALSE_POSITIVE, note: ' ' }), /Explain why/);
  assert.equal(validateFindingVerdict({ verdict: FINDING_VERDICT.FALSE_POSITIVE, note: 'Kata ini nama produk resmi.' }), '');
  assert.match(validateFindingVerdict({ verdict: 'maybe' }), /Choose Valid or False positive/);
});

test('finding verdicts are stored per finding, logged, and counted; a later verdict replaces the earlier one', () => {
  let next = applyFindingVerdict(checked, { findingId: 'RULE-002-F1', findingTitle: 'Disclaimer tidak lengkap', verdict: FINDING_VERDICT.VALID, author: 'Rafi' });
  next = applyFindingVerdict(next, { findingId: 'RULE-005-F1', verdict: FINDING_VERDICT.FALSE_POSITIVE, note: 'Batas maksimum ada di gambar.' });
  assert.deepEqual(findingProgress(next), { total: 3, assessed: 2, falsePositive: 1 });
  assert.equal(next.review.status, REVIEW_STATUS.PENDING, 'a verdict does not change the review status');
  next = applyFindingVerdict(next, { findingId: 'RULE-005-F1', verdict: FINDING_VERDICT.VALID });
  assert.deepEqual(findingProgress(next), { total: 3, assessed: 2, falsePositive: 0 });
  assert.equal(next.review.log.length, 3);
  assert.equal(next.review.log[0].type, 'finding');
  // A status update afterwards keeps the verdicts.
  const decided = applyReviewUpdate(next, { status: REVIEW_STATUS.APPROVED, note: 'OK' });
  assert.equal(reviewOf(decided).findings['RULE-002-F1'].verdict, FINDING_VERDICT.VALID);
});
