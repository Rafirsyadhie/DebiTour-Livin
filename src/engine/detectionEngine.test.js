import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeContent } from './detectionEngine.js';
import { defaultRules } from '../data/defaultRules.js';
import { defaultDetectionSettings } from '../data/defaultDetectionSettings.js';

const DISCLAIMER = 'Bank Mandiri berizin dan diawasi oleh OJK dan BI.';
const LPS = 'Bank Mandiri berizin dan diawasi oleh OJK dan BI, serta merupakan peserta penjaminan LPS.';

function run(text, { rules = defaultRules(), settings = defaultDetectionSettings() } = {}) {
  return analyzeContent(text, { rules, settings });
}
const rule = (result, id) => result.ruleResults.find((r) => r.ruleId === id);

test('word boundary: "tai" and "asu" do not match inside "pantai" or "asuransi"', () => {
  const r = run(`Liburan ke pantai lebih santai dengan perlindungan asuransi perjalanan. ${DISCLAIMER}`);
  assert.equal(rule(r, 'RULE-001').findings.filter((f) => f.type === 'FORBIDDEN_WORD').length, 0);
});

test('forbidden word is reported once per entry with every occurrence attached', () => {
  const r = run(`Jangan goblok! Yang goblok rugi sendiri. ${DISCLAIMER}`);
  const words = rule(r, 'RULE-001').findings.filter((f) => f.type === 'FORBIDDEN_WORD');
  assert.equal(words.length, 1);
  assert.equal(words[0].occurrences.length, 2);
  assert.equal(rule(r, 'RULE-001').status, 'ISSUE');
});

test('LPS rule is NOT APPLICABLE for non-funding products and ISSUE when missing for funding', () => {
  const card = run(`Nikmati kartu kredit untuk belanja harian. ${DISCLAIMER}`);
  assert.equal(rule(card, 'RULE-003').status, 'NOT_APPLICABLE');
  const savings = run(`Buka tabungan sekarang. ${DISCLAIMER}`);
  assert.equal(rule(savings, 'RULE-003').status, 'ISSUE');
  const ok = run(`Buka tabungan sekarang. ${LPS}`);
  assert.equal(rule(ok, 'RULE-003').status, 'PASS');
  assert.equal(rule(ok, 'RULE-002').status, 'PASS');
});

test('disclaimer tolerates case and spacing, flags typos as WARNING and missing words as ISSUE', () => {
  assert.equal(rule(run('BANK MANDIRI   berizin dan diawasi\noleh ojk dan bi'), 'RULE-002').status, 'PASS');
  const typo = rule(run('Bank Mandiri berizin dan diawsi oleh OJK dan BI'), 'RULE-002');
  assert.equal(typo.status, 'WARNING');
  assert.equal(typo.findings[0].type, 'DISCLAIMER_VARIANT');
  const changed = rule(run('Bank Mandiri berizin dan diawasi oleh OJK'), 'RULE-002');
  assert.equal(changed.status, 'ISSUE');
  assert.equal(changed.findings[0].type, 'DISCLAIMER_INCOMPLETE');
  assert.equal(rule(run('Promo menarik setiap hari.'), 'RULE-002').findings[0].type, 'DISCLAIMER_MISSING');
});

test('asterisk with a matching footnote is accepted, without one it is a WARNING', () => {
  const explained = run(`Cashback 10%* maks. Rp50.000.\n*Syarat dan ketentuan berlaku. ${DISCLAIMER}`);
  assert.equal(rule(explained, 'RULE-009').findings.filter((f) => f.type === 'UNEXPLAINED_FOOTNOTE').length, 0);
  const bare = run(`Cashback 10%* maks. Rp50.000. Syarat dan ketentuan berlaku. ${DISCLAIMER}`);
  assert.equal(rule(bare, 'RULE-009').findings[0].type, 'UNEXPLAINED_FOOTNOTE');
  // The asterisk is checked by the Asterisk Usage rule only, not twice.
  assert.equal(rule(bare, 'RULE-001').findings.filter((f) => f.type === 'UNEXPLAINED_FOOTNOTE').length, 0);
});

test('asterisk rule: N/A without asterisk, needs a reference (4a), flags hidden limits (4b)', () => {
  assert.equal(rule(run(`Buka rekening sekarang. ${DISCLAIMER}`), 'RULE-009').status, 'NOT_APPLICABLE');
  const good = run(`Cashback 10%* maks. Rp50.000.\n*Info lengkap di bankmandiri.co.id\n${DISCLAIMER}`);
  assert.equal(rule(good, 'RULE-009').status, 'PASS');
  const noRef = run(`Cashback 10%* maks. Rp50.000.\n*Syarat dan ketentuan berlaku.\n${DISCLAIMER}`);
  assert.equal(rule(noRef, 'RULE-009').findings[0].type, 'FOOTNOTE_NO_REFERENCE');
  const hidden = run(`Gratis biaya admin*\n*Hanya untuk saldo minimal Rp10 juta. Info di bankmandiri.co.id\n${DISCLAIMER}`);
  assert.deepEqual(rule(hidden, 'RULE-009').findings.map((f) => f.type), ['FOOTNOTE_HIDES_TERMS']);
});

test('superlative rule: flags paling/ter-/nomor satu/top without a source, ignores top up and addresses', () => {
  const r = rule(run(`Tabungan paling untung, bunga tertinggi, nomor satu di Indonesia! ${DISCLAIMER}`), 'RULE-010');
  assert.equal(r.status, 'WARNING');
  assert.equal(r.findings[0].occurrences.length, 3);
  const clean = rule(run(`Top up saldo dan terima transfer di Jl. Sudirman No. 1, tersedia setiap hari. ${DISCLAIMER}`), 'RULE-010');
  assert.equal(clean.status, 'PASS');
  const sourced = rule(run(`Bank terbaik 2026. Sumber: Survei Kepuasan Nasabah 2026. ${DISCLAIMER}`), 'RULE-010');
  assert.equal(sourced.status, 'PASS');
  assert.equal(sourced.notes.length, 1);
});

test('exaggerated wording (5b): "pasti aman" is an ISSUE, plain "aman" a WARNING', () => {
  const r = rule(run(`Investasi ini pasti aman dan tidak mengandung risiko. ${DISCLAIMER}`), 'RULE-004');
  assert.equal(r.status, 'ISSUE');
  assert.deepEqual(r.findings.map((f) => f.matchedText.toLowerCase()).sort(), ['pasti aman', 'tidak mengandung risiko']);
  assert.equal(rule(run(`Transaksi aman dari rumah. ${DISCLAIMER}`), 'RULE-004').status, 'WARNING');
});

test('negated claims and warnings are not flagged', () => {
  const r = run(`Produk ini tidak dijamin untung. Jangan berikan kode OTP kepada siapa pun. ${DISCLAIMER}`);
  assert.equal(rule(r, 'RULE-004').status, 'PASS');
  assert.equal(rule(r, 'RULE-008').status, 'PASS');
  const bad = run(`Segera kirimkan kode OTP Anda. ${DISCLAIMER}`);
  assert.equal(rule(bad, 'RULE-008').status, 'ISSUE');
});

test('rate without period is a WARNING; "tanpa" is not read as "p.a."', () => {
  const r = run(`Imbal hasil hingga 8% dan tanpa biaya admin. ${DISCLAIMER}`);
  assert.equal(rule(r, 'RULE-005').status, 'WARNING');
  const ok = run(`Bunga deposito 4% p.a. ${DISCLAIMER}`);
  assert.equal(rule(ok, 'RULE-005').status, 'PASS');
});

test('inactive rules are not evaluated and overall status follows priority', () => {
  const rules = defaultRules().map((r) => (r.id === 'RULE-002' ? { ...r, active: false } : r));
  const r = run('Promo menarik setiap hari.', { rules });
  assert.equal(rule(r, 'RULE-002'), undefined);
  assert.equal(r.overallStatus, 'ISSUE'); // promo without S&K
  const pass = run(`Kelola keuangan keluarga dengan lebih teratur. ${DISCLAIMER}`);
  assert.equal(pass.overallStatus, 'PASS');
});

test('content dominated by English is an ISSUE; allowed product names are exempt', () => {
  const en = run(`Get your free bonus now and enjoy the best deals for you. ${DISCLAIMER}`);
  assert.equal(rule(en, 'RULE-001').findings[0].type, 'FOREIGN_LANGUAGE_DOMINANT');
  const id = run(`Transfer lebih cepat lewat Livin' by Mandiri. ${DISCLAIMER}`);
  assert.equal(rule(id, 'RULE-001').status, 'PASS');
});

test('invalid regex in a rule is reported as a configuration warning, never PASS', () => {
  const rules = [
    { id: 'X-1', name: 'Broken', active: true, detectionType: 'TEXT_PATTERN', severity: 'ISSUE', condition: { pattern: '([a-z' } },
  ];
  const r = run('apa saja', { rules });
  assert.equal(r.ruleResults[0].status, 'WARNING');
  assert.equal(r.ruleResults[0].findings[0].type, 'RULE_CONFIG_ERROR');
});
