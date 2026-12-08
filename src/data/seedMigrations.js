// Brings data saved by an older release up to the current seed. Seeds only
// fill empty storage, so without this, existing browsers would never see rules
// or dictionary entries added later.

import { defaultRules } from './defaultRules.js';
import { PHRASES_ADDED_V2, PHRASES_RETIRED_V2, defaultDetectionSettings } from './defaultDetectionSettings.js';

export const SEED_VERSION = 3;

// v3 made superlatives an ISSUE with no source exception; a v2 copy still
// carries this timestamp only if nobody edited it.
const SUPERLATIVE_V2_UPDATED_AT = '2026-12-08T09:00:00.000Z';

export function nextRuleId(rules) {
  const max = rules.reduce((m, r) => Math.max(m, Number(String(r.id).match(/(\d+)$/)?.[1] || 0)), 0);
  return `RULE-${String(max + 1).padStart(3, '0')}`;
}

const NEW_VALIDATORS_V2 = ['asteriskUsage', 'superlativeClaims'];

export function migrateRules(rules) {
  const seeds = defaultRules();
  const out = [...rules];
  for (const validator of NEW_VALIDATORS_V2) {
    if (out.some((r) => r.condition?.validator === validator)) continue;
    const seed = seeds.find((r) => r.condition?.validator === validator);
    out.push(out.some((r) => r.id === seed.id) ? { ...seed, id: nextRuleId(out) } : seed);
  }
  const superlative = seeds.find((r) => r.condition?.validator === 'superlativeClaims');
  return out.map((r) =>
    r.condition?.validator === 'superlativeClaims' && r.updatedAt === SUPERLATIVE_V2_UPDATED_AT
      ? { ...superlative, id: r.id, active: r.active }
      : r,
  );
}

export function migrateDetection(detection) {
  const seeds = defaultDetectionSettings();
  const lower = (s) => String(s || '').toLowerCase();
  const retired = new Set(PHRASES_RETIRED_V2.map(lower));
  const phrases = (detection.forbiddenPhrases || []).map((p) =>
    retired.has(lower(p.phrase)) && p.category === 'Superlatif Tanpa Dasar' ? { ...p, active: false } : p,
  );
  const present = new Set(phrases.map((p) => lower(p.phrase)));
  const added = seeds.forbiddenPhrases.filter((p) => PHRASES_ADDED_V2.includes(p.phrase) && !present.has(lower(p.phrase)));
  const symbols = (detection.forbiddenSymbols || []).map((s) => (s.symbol === '*' && s.footnoteAware ? { ...s, active: false } : s));
  return { ...detection, forbiddenPhrases: [...phrases, ...added], forbiddenSymbols: symbols };
}
