import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultRules } from './defaultRules.js';
import { defaultDetectionSettings } from './defaultDetectionSettings.js';
import { migrateDetection, migrateRules } from './seedMigrations.js';

const v1Rules = () => defaultRules().filter((r) => !['asteriskUsage', 'superlativeClaims'].includes(r.condition?.validator));

test('v1 rules gain the new rules once, with a fresh id when the seed id is taken', () => {
  const custom = { id: 'RULE-009', name: 'Custom', detectionType: 'TEXT_PATTERN', condition: {} };
  const migrated = migrateRules([...v1Rules(), custom]);
  assert.equal(migrated.length, 11);
  assert.deepEqual(migrated.slice(-2).map((r) => r.id), ['RULE-010', 'RULE-011']);
  assert.equal(migrateRules(migrated).length, 11);
});

test('an unedited v2 superlative rule becomes an ISSUE; an edited one is left alone', () => {
  const seed = defaultRules().find((r) => r.id === 'RULE-010');
  const v2 = { ...seed, severity: 'WARNING', active: false, updatedAt: '2026-12-08T09:00:00.000Z' };
  const migrated = migrateRules([...v1Rules(), defaultRules().find((r) => r.id === 'RULE-009'), v2]).find((r) => r.id === 'RULE-010');
  assert.equal(migrated.severity, 'ISSUE');
  assert.equal(migrated.active, false);
  const edited = { ...v2, updatedAt: '2026-12-08T10:30:00.000Z' };
  assert.equal(migrateRules([...v1Rules(), edited]).find((r) => r.id === 'RULE-010').severity, 'WARNING');
});

test('v1 dictionaries: superlative phrases and "*" retired, 5b phrases added without duplicates', () => {
  const v1 = defaultDetectionSettings();
  v1.forbiddenPhrases = v1.forbiddenPhrases
    .filter((p) => !['pasti aman', 'dijamin aman', 'tidak mengandung risiko', 'tidak ada risiko', 'aman'].includes(p.phrase))
    .map((p) => ({ ...p, active: true }));
  v1.forbiddenSymbols = v1.forbiddenSymbols.map((s) => (s.symbol === '*' ? { ...s, active: true } : s));
  const d = migrateDetection(v1);
  assert.equal(d.forbiddenPhrases.find((p) => p.phrase === 'termurah').active, false);
  assert.equal(d.forbiddenPhrases.filter((p) => p.phrase === 'aman').length, 1);
  assert.equal(d.forbiddenSymbols.find((s) => s.symbol === '*').active, false);
  assert.equal(migrateDetection(d).forbiddenPhrases.length, d.forbiddenPhrases.length);
});
