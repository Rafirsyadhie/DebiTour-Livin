import test from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_STATUS, applyReviewUpdate, reviewOf, validateReviewUpdate } from './review.js';

const entry = { id: 'CHK-1', overallStatus: 'ISSUE' };

test('a check without a review is pending with an empty log', () => {
  assert.deepEqual(reviewOf(entry), { status: REVIEW_STATUS.PENDING, updatedAt: null, log: [] });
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
