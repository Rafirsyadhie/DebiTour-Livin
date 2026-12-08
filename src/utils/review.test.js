import test from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_STATUS, applyReviewUpdate, applyRuleStatus, finalRuleStatus, reviewOf, reviewedEntry, reviewedOverall, reviewedRuleResults, validateReviewUpdate, validateRuleStatus } from './review.js';

const entry = { id: 'CHK-1', overallStatus: 'ISSUE' };

test('a check without a review is pending with an empty log', () => {
  assert.deepEqual(reviewOf(entry), { status: REVIEW_STATUS.PENDING, updatedAt: null, rules: {}, log: [] });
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
  id: 'CHK-0002',
  overallStatus: 'ISSUE',
  ruleResults: [
    { ruleId: 'RULE-002', ruleName: 'Bank Mandiri Disclaimer', status: 'ISSUE', findings: [{ id: 'RULE-002-F1' }] },
    { ruleId: 'RULE-005', ruleName: 'Rate & Promo', status: 'WARNING', findings: [{ id: 'RULE-005-F1' }] },
    { ruleId: 'RULE-009', ruleName: 'Asterisk Usage', status: 'PASS', findings: [] },
    { ruleId: 'RULE-007', ruleName: 'Investment Risk', status: 'NOT_APPLICABLE', findings: [] },
  ],
};
const rule = (id) => checked.ruleResults.find((r) => r.ruleId === id);

test('a manual rule status needs a different status and a note', () => {
  assert.equal(validateRuleStatus(checked, rule('RULE-002'), { status: 'PASS', note: 'Disclaimer ada di halaman 2.' }), '');
  assert.match(validateRuleStatus(checked, rule('RULE-002'), { status: 'PASS', note: ' ' }), /Write a note/);
  assert.match(validateRuleStatus(checked, rule('RULE-002'), { status: 'ISSUE', note: 'x' }), /different status/);
  assert.match(validateRuleStatus(checked, rule('RULE-002'), { status: 'MAYBE', note: 'x' }), /Choose a status/);
});

test('manual statuses change the reviewed overall but never the engine result, and are logged', () => {
  let next = applyRuleStatus(checked, { ruleId: 'RULE-002', status: 'PASS', note: 'Disclaimer ada di halaman 2.', author: 'Rafi' });
  assert.equal(next.overallStatus, 'ISSUE', 'engine overall is unchanged');
  assert.equal(rule('RULE-002').status, 'ISSUE');
  assert.equal(finalRuleStatus(next, rule('RULE-002')), 'PASS');
  assert.equal(reviewedOverall(next), 'WARNING');
  next = applyRuleStatus(next, { ruleId: 'RULE-005', status: 'NOT_APPLICABLE', note: 'Bukan promo.' });
  assert.equal(reviewedOverall(next), 'PASS');
  next = applyRuleStatus(next, { ruleId: 'RULE-009', status: 'ISSUE', note: 'Asterisk terlalu kecil di visual.' });
  assert.equal(reviewedOverall(next), 'ISSUE');
  const reviewed = reviewedRuleResults(next).find((r) => r.ruleId === 'RULE-009');
  assert.deepEqual([reviewed.status, reviewed.engineStatus], ['ISSUE', 'PASS']);
  assert.deepEqual(next.review.log.map((i) => [i.type, i.ruleId, i.from, i.to]), [
    ['rule', 'RULE-002', 'ISSUE', 'PASS'],
    ['rule', 'RULE-005', 'WARNING', 'NOT_APPLICABLE'],
    ['rule', 'RULE-009', 'PASS', 'ISSUE'],
  ]);
  // Back to the engine's own status removes the override but is still logged.
  next = applyRuleStatus(next, { ruleId: 'RULE-009', status: 'PASS', note: 'Dicek ulang, ukuran cukup.' });
  assert.equal(reviewOf(next).rules['RULE-009'], undefined);
  assert.equal(next.review.log.length, 4);
  // A review status update keeps the manual statuses.
  const decided = applyReviewUpdate(next, { status: REVIEW_STATUS.APPROVED, note: 'OK' });
  assert.equal(reviewOf(decided).rules['RULE-002'].status, 'PASS');
});

test('without manual statuses the reviewed overall is the engine overall', () => {
  assert.equal(reviewedOverall(checked), 'ISSUE');
});

test('the reviewed entry recomputes overall and counts but keeps the engine values', () => {
  const next = applyRuleStatus(checked, { ruleId: 'RULE-002', status: 'PASS', note: 'OK di halaman 2.' });
  const shown = reviewedEntry({ ...next, summary: { total: 4, checked: 3, pass: 1, warning: 1, issue: 1, na: 1, findings: 2 } });
  assert.equal(shown.overallStatus, 'WARNING');
  assert.equal(shown.engineOverallStatus, 'ISSUE');
  assert.equal(shown.manualRuleCount, 1);
  assert.deepEqual([shown.summary.pass, shown.summary.warning, shown.summary.issue, shown.summary.na, shown.summary.findings], [2, 1, 0, 1, 2]);
  assert.equal(reviewedEntry(shown).overallStatus, 'WARNING', 'applying twice changes nothing');
  assert.equal(reviewedEntry(checked), checked, 'no manual status: same object');
  // A further change made on the shown entry still compares against the engine status.
  const back = applyRuleStatus(shown, { ruleId: 'RULE-002', status: 'ISSUE', note: 'Ternyata tetap kurang.' });
  assert.equal(reviewOf(back).rules['RULE-002'], undefined);
});
