import { escapeRegExp } from '../utils/textUtils.js';
import { NEGATION_WORDS, PRODUCT_CONTEXT_LABEL } from './constants.js';

const SUFFIX = '(?:nya|mu|ku)?';

/**
 * Detects which product contexts the content talks about, using the Context
 * Keywords from Detection Settings. A keyword matches as a whole word and may
 * carry the possessive suffixes -nya, -mu, -ku ("tabunganmu").
 * Returns { [contextId]: [{ keyword, count, occurrences }] }.
 */
export function detectProductContexts(text, customKeywords = []) {
  const contexts = {};
  for (const entry of customKeywords) {
    if (entry.active === false || !entry.keyword || !entry.context) continue;
    const source = escapeRegExp(entry.keyword.trim()).replace(/\s+/g, '\\s+');
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${source}${SUFFIX}(?![\\p{L}\\p{N}])`, 'giu');
    const occurrences = [];
    let m;
    while ((m = re.exec(text)) !== null) {
      occurrences.push({ start: m.index, end: m.index + m[0].length });
    }
    if (!occurrences.length) continue;
    (contexts[entry.context] ||= []).push({ keyword: entry.keyword, count: occurrences.length, occurrences });
  }
  return contexts;
}

/**
 * Decides whether a rule applies to this content. Rules without an appliesTo
 * list always apply. Rules limited to product contexts apply only when at least
 * one of those contexts was detected; otherwise they are NOT APPLICABLE, never
 * an automatic ISSUE.
 */
export function resolveApplicability(rule, contexts) {
  const targets = Array.isArray(rule.appliesTo) ? rule.appliesTo.filter(Boolean) : [];
  if (!targets.length) return { applicable: true, triggers: [], reason: '' };
  const triggers = [];
  for (const id of targets) {
    for (const hit of contexts[id] || []) triggers.push({ context: id, keyword: hit.keyword, count: hit.count });
  }
  const labels = targets.map((id) => PRODUCT_CONTEXT_LABEL[id] || id).join(', ');
  if (!triggers.length) {
    return {
      applicable: false,
      triggers,
      reason: `Rule ini hanya berlaku untuk konten ${labels}. Tidak ditemukan kata kunci konteks tersebut di konten.`,
    };
  }
  const words = [...new Set(triggers.map((t) => t.keyword.toLowerCase()))].join(', ');
  return {
    applicable: true,
    triggers,
    reason: `Berlaku karena konten membahas ${labels} (kata kunci: ${words}).`,
  };
}

/**
 * True when one of the few words right before `index` is a negation, e.g.
 * "tidak dijamin untung" or "jangan berikan PIN". Used to avoid flagging
 * statements that say the opposite of the forbidden claim.
 */
export function isNegated(text, index, lookback = 3) {
  const before = text.slice(Math.max(0, index - 60), index);
  const sentence = before.split(/[.!?;\n]/).pop() || '';
  const words = sentence.toLowerCase().match(/[\p{L}]+/gu) || [];
  return words.slice(-lookback).some((w) => NEGATION_WORDS.has(w));
}
