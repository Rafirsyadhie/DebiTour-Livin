// LocalStorage keys, history helpers and configuration import/export.

import { analyzeContent } from '../engine/detectionEngine.js';
import { defaultRules } from '../data/defaultRules.js';
import { defaultDetectionSettings } from '../data/defaultDetectionSettings.js';
import { SAMPLE_CONTENTS } from '../data/sampleContents.js';
import { truncate } from './textUtils.js';

export const STORAGE_PREFIX = 'mcc:';
export const KEYS = {
  rules: `${STORAGE_PREFIX}rules`,
  detection: `${STORAGE_PREFIX}detection`,
  history: `${STORAGE_PREFIX}history`,
  app: `${STORAGE_PREFIX}app`,
};

export const CONFIG_SCHEMA = 'marketing-compliance-checker/config';
export const CONFIG_VERSION = 1;
export const APP_VERSION = '1.0.0';

export const DEFAULT_APP_SETTINGS = {
  profileName: 'Marketing Reviewer',
  profileUnit: 'Marketing Communication',
  storeFullText: true,
  historyLimit: 100,
  notificationsSeenAt: null,
  lastCheckNumber: 0,
  seedVersion: 3,
};


// Check IDs are short running numbers: CHK-0001, CHK-0002, ... The highest
// number ever handed out is kept in app settings (lastCheckNumber) so a
// deleted check's number is never reused.
const CHECK_ID = /^CHK-(\d+)$/;

export const formatCheckId = (n) => `CHK-${String(n).padStart(4, '0')}`;

/** The highest running number among the entries (0 when none). */
export function maxCheckNumber(entries) {
  return (entries || []).reduce((m, e) => Math.max(m, Number(CHECK_ID.exec(e.id)?.[1] || 0)), 0);
}

/**
 * Gives every entry still carrying the old long ID (CHK-20261208-AB12) a
 * running number after `last`, oldest first. Returns { history, last }.
 */
export function renumberLegacyIds(entries, last = 0) {
  let n = Math.max(last, maxCheckNumber(entries));
  const legacy = entries.filter((e) => !CHECK_ID.test(e.id)).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  if (!legacy.length) return { history: entries, last: n };
  const ids = new Map(legacy.map((e) => [e, formatCheckId((n += 1))]));
  return { history: entries.map((e) => (ids.has(e) ? { ...e, id: ids.get(e) } : e)), last: n };
}

/** Builds the record stored in Check History for one analysis. */
export function buildHistoryEntry(result, { id, text, inputType = 'text', fileName, ocrConfidence, storeFullText = true, createdAt, sample }) {
  return {
    id,
    createdAt: createdAt || new Date().toISOString(),
    inputType,
    ...(fileName ? { fileName } : {}),
    ...(typeof ocrConfidence === 'number' ? { ocrConfidence: Math.round(ocrConfidence) } : {}),
    preview: truncate(text, 160),
    text: storeFullText ? text : null,
    ...result,
    ...(sample ? { sample: true } : {}),
  };
}

/**
 * First-run history. Every sample is analysed by the real engine with the
 * default rules, then spread over the past two weeks so the dashboard has
 * something to show. Entries are flagged `sample` and can be cleared.
 */
export function buildSampleHistory() {
  const rules = defaultRules();
  const settings = defaultDetectionSettings();
  const now = Date.now();
  const day = 86_400_000;
  const offsets = [0.1, 0.4, 1.2, 1.6, 2.5, 3.3, 4.7, 5.2, 6.8, 8.1, 9.6, 12.4];
  const entries = SAMPLE_CONTENTS.map((sample, i) => {
    const createdAt = new Date(now - offsets[i % offsets.length] * day - i * 3_600_000).toISOString();
    const result = analyzeContent(sample.text, { rules, settings });
    return buildHistoryEntry(result, { text: sample.text, createdAt, sample: true });
  });
  return renumberLegacyIds(entries).history.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function exportConfiguration({ rules, detection, app }) {
  const { notificationsSeenAt, ...appSettings } = app;
  return {
    schema: CONFIG_SCHEMA,
    version: CONFIG_VERSION,
    exportedAt: new Date().toISOString(),
    rules,
    detection,
    app: appSettings,
  };
}

const DICT_KEYS = ['forbiddenWords', 'forbiddenPhrases', 'forbiddenSymbols', 'customKeywords', 'allowedWords'];

/** Validates an imported configuration file. Returns { ok, data, errors }. */
export function validateConfiguration(json) {
  const errors = [];
  if (!json || typeof json !== 'object') return { ok: false, errors: ['The file does not contain a JSON object.'] };
  if (json.schema !== CONFIG_SCHEMA) errors.push('This file is not a Marketing Compliance Checker configuration export.');
  if (!Array.isArray(json.rules)) errors.push('The "rules" list is missing.');
  else {
    json.rules.forEach((r, i) => {
      if (!r || !r.id || !r.name || !r.detectionType) errors.push(`Rule ${i + 1} is missing its id, name or detectionType.`);
    });
  }
  if (!json.detection || typeof json.detection !== 'object') errors.push('The "detection" settings are missing.');
  else {
    for (const k of DICT_KEYS) {
      if (!Array.isArray(json.detection[k])) errors.push(`The "${k}" dictionary is missing or is not a list.`);
    }
  }
  if (errors.length) return { ok: false, errors };
  const defaults = defaultDetectionSettings();
  return {
    ok: true,
    errors: [],
    data: {
      rules: json.rules,
      detection: { ...json.detection, parameters: { ...defaults.parameters, ...(json.detection.parameters || {}) } },
      app: json.app && typeof json.app === 'object' ? json.app : null,
    },
  };
}

export function storageUsageBytes() {
  let total = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) total += (key.length + (window.localStorage.getItem(key) || '').length) * 2;
    }
  } catch {
    return 0;
  }
  return total;
}

export function clearAllLocalData() {
  Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
}
