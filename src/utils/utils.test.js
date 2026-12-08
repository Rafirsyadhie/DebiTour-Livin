import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSegments } from './highlight.js';
import { buildTextReport } from './reportUtils.js';
import { buildHistoryEntry, exportConfiguration, formatCheckId, renumberLegacyIds, validateConfiguration, DEFAULT_APP_SETTINGS } from './storage.js';
import { analyzeContent } from '../engine/detectionEngine.js';
import { defaultRules } from '../data/defaultRules.js';
import { defaultDetectionSettings } from '../data/defaultDetectionSettings.js';

const finding = (id, severity, ...spans) => ({ id, severity, occurrences: spans.map(([start, end]) => ({ start, end })) });

test('highlight segments cover the text once and merge overlaps by severity', () => {
  const text = 'Pasti untung tanpa risiko';
  const results = [
    { findings: [finding('R1-F1', 'WARNING', [0, 12])] },
    { findings: [finding('R2-F1', 'ISSUE', [6, 25])] },
  ];
  const segs = buildSegments(text, results);
  assert.equal(segs.map((s) => text.slice(s.start, s.end)).join(''), text);
  assert.deepEqual(
    segs.map((s) => [text.slice(s.start, s.end), s.severity, s.ids]),
    [
      ['Pasti ', 'WARNING', ['R1-F1']],
      ['untung', 'ISSUE', ['R1-F1', 'R2-F1']],
      [' tanpa risiko', 'ISSUE', ['R2-F1']],
    ],
  );
});

test('highlight ignores out-of-range occurrences and returns one plain segment without findings', () => {
  const text = 'Halo';
  assert.deepEqual(buildSegments(text, [{ findings: [finding('X', 'ISSUE', [2, 99])] }]), [{ start: 0, end: 4, ids: [], severity: null }]);
});

test('history entry respects the store-full-text setting', () => {
  const text = 'Tabungan Mandiri bunga 3% p.a. Bank Mandiri berizin dan diawasi oleh OJK dan BI.';
  const result = analyzeContent(text, { rules: defaultRules(), settings: defaultDetectionSettings() });
  const kept = buildHistoryEntry(result, { id: 'CHK-0007', text, storeFullText: true });
  const hidden = buildHistoryEntry(result, { text, storeFullText: false });
  assert.equal(kept.id, 'CHK-0007');
  assert.equal(kept.text, text);
  assert.equal(hidden.text, null);
  assert.ok(hidden.preview.length <= 160);
  assert.equal(hidden.overallStatus, result.overallStatus);
});

test('text report lists every rule with its status and the review note', () => {
  const text = 'Investasi reksa dana pasti untung!! Bank Mandiri berizin dan diawasi oleh OJK dan BI.';
  const result = analyzeContent(text, { rules: defaultRules(), settings: defaultDetectionSettings() });
  const entry = buildHistoryEntry(result, { text });
  const report = buildTextReport(entry);
  assert.match(report, /Overall status: ISSUE/);
  for (const r of result.ruleResults) assert.ok(report.includes(`${r.ruleId} · ${r.ruleName}`), r.ruleId);
  assert.match(report, /requires validation/);
  assert.ok(report.endsWith(text));
  assert.ok(!buildTextReport({ ...entry, text: null }).includes('CONTENT CHECKED'));
});

test('configuration export round-trips through validation; bad files are rejected', () => {
  const exported = exportConfiguration({ rules: defaultRules(), detection: defaultDetectionSettings(), app: { ...DEFAULT_APP_SETTINGS, notificationsSeenAt: 'x' } });
  assert.equal('notificationsSeenAt' in exported.app, false);
  const ok = validateConfiguration(JSON.parse(JSON.stringify(exported)));
  assert.equal(ok.ok, true);
  assert.equal(ok.data.rules.length, defaultRules().length);

  const bad = validateConfiguration({ schema: 'other', rules: [{ id: 'R' }], detection: { forbiddenWords: [] } });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => e.includes('not a Marketing Compliance Checker')));
  assert.ok(bad.errors.some((e) => e.includes('Rule 1')));
  assert.ok(bad.errors.some((e) => e.includes('forbiddenPhrases')));
  assert.equal(validateConfiguration(null).ok, false);
});

test('old long check IDs are renumbered oldest first after the highest number in use', () => {
  const entries = [
    { id: 'CHK-20261208-AB12', createdAt: '2026-12-08T09:00:00Z' },
    { id: 'CHK-0003', createdAt: '2026-12-07T09:00:00Z' },
    { id: 'CHK-20261201-ZZ99', createdAt: '2026-12-01T09:00:00Z' },
  ];
  const { history, last } = renumberLegacyIds(entries, 5);
  assert.deepEqual(history.map((e) => e.id), ['CHK-0007', 'CHK-0003', 'CHK-0006']);
  assert.equal(last, 7);
  const again = renumberLegacyIds(history, last);
  assert.equal(again.history, history, 'nothing left to renumber returns the same array');
  assert.equal(formatCheckId(12345), 'CHK-12345');
});
