// Builds the check report as plain text (clipboard) and as a PDF (jsPDF, loaded
// on demand). Both are generated in the browser from the stored result.

import { STATUS } from '../engine/constants.js';
import { formatDateTime } from './format.js';
import { REVIEW_LABEL, reviewOf } from './review.js';

const STATUS_TEXT = { [STATUS.PASS]: 'PASS', [STATUS.WARNING]: 'WARNING', [STATUS.ISSUE]: 'ISSUE', [STATUS.NA]: 'N/A' };

// One line per log item: a review status change, a manual rule status, or a note.
function logHeadline(item) {
  if (item.type === 'rule') return `${item.ruleId} ${item.ruleName}: ${STATUS_TEXT[item.from]} -> ${STATUS_TEXT[item.to]}`;
  if (item.type) return '';
  return item.from !== item.to ? `${REVIEW_LABEL[item.from]} -> ${REVIEW_LABEL[item.to]}` : '';
}

// "Manual: PASS (engine ISSUE) by Rafi - note", or '' when the engine status stands.
function manualText(review, rule) {
  const m = review.rules[rule.ruleId];
  if (!m) return '';
  return `Manual: ${STATUS_TEXT[m.status]} (engine ${STATUS_TEXT[rule.engineStatus ?? rule.status]}) by ${m.author}${m.note ? ` - ${m.note}` : ''}`;
}
export const REVIEW_NOTE =
  'This result is an initial screening by a rule-based engine. Final approval still requires validation by a reviewer or the Compliance team.';

export function inputLabel(entry) {
  if (entry.inputType !== 'image' && entry.inputType !== 'pdf') return 'Text';
  const parts = [entry.inputType === 'pdf' ? 'PDF' : 'Image (OCR)'];
  if (entry.fileName) parts.push(entry.fileName);
  if (typeof entry.ocrConfidence === 'number') parts.push(`confidence ${entry.ocrConfidence}%`);
  return parts.join(' · ');
}

function locationText(f) {
  if (!f.location) return '';
  const more = f.occurrences.length > 1 ? ` (+${f.occurrences.length - 1} more)` : '';
  return `line ${f.location.line}, column ${f.location.col}${more}`;
}

/** Plain-text report for the clipboard. */
export function buildTextReport(entry, text = entry.text) {
  const s = entry.summary;
  const out = [];
  out.push('MARKETING COMPLIANCE CHECK REPORT');
  out.push('='.repeat(34));
  out.push(`Check ID      : ${entry.id}`);
  out.push(`Checked at    : ${formatDateTime(entry.createdAt)}`);
  out.push(`Input         : ${inputLabel(entry)}`);
  out.push(`Engine        : ${entry.engine?.kind || 'Rule-based'} v${entry.engine?.version || '-'}`);
  out.push(`Overall status: ${STATUS_TEXT[entry.overallStatus]}`);
  out.push(`Review status : ${REVIEW_LABEL[reviewOf(entry).status]}`);
  if (entry.engineOverallStatus) out.push(`Engine status : ${STATUS_TEXT[entry.engineOverallStatus]} (before manual changes)`);
  out.push('');
  out.push(`Rules checked: ${s.checked} of ${s.total} active · Passed ${s.pass} · Warning ${s.warning} · Issue ${s.issue} · Not applicable ${s.na}`);
  out.push(`Findings: ${s.findings} (${s.issueFindings} issue, ${s.warningFindings} warning)`);
  out.push('');
  out.push(`Note: ${REVIEW_NOTE}`);
  out.push('');
  const review = reviewOf(entry);
  const { log } = review;
  if (log.length) {
    out.push('REVIEW LOG');
    out.push('-'.repeat(10));
    for (const item of log) {
      const headline = logHeadline(item);
      out.push(`${formatDateTime(item.at)} · ${item.author}${headline ? ` · ${headline}` : ''}`);
      if (item.note) out.push(`  ${item.note.replace(/\n/g, '\n  ')}`);
    }
    out.push('');
  }
  out.push('RULE RESULTS');
  out.push('-'.repeat(12));
  for (const r of entry.ruleResults) {
    out.push('');
    const manual = manualText(review, r);
    out.push(`[${STATUS_TEXT[review.rules[r.ruleId]?.status || r.status]}] ${r.ruleId} · ${r.ruleName}`);
    if (manual) out.push(`  ${manual}`);
    if ((r.engineStatus ?? r.status) === STATUS.NA || (r.engineStatus ?? r.status) === STATUS.PASS) {
      if (r.summary) out.push(`  ${r.summary}`);
      continue;
    }
    r.findings.forEach((f, i) => {
      out.push(`  ${i + 1}. ${f.title} (${f.severity === 'ISSUE' ? 'Issue' : 'Warning'})`);
      if (f.matchedText) out.push(`     Text      : "${f.matchedText}"`);
      if (f.location) out.push(`     Location  : ${locationText(f)}`);
      out.push(`     Reason    : ${f.reason}`);
      if (f.suggestion) out.push(`     Suggestion: ${f.suggestion}`);
    });
  }
  if (text) {
    out.push('');
    out.push('CONTENT CHECKED');
    out.push('-'.repeat(15));
    out.push(text);
  }
  return out.join('\n');
}

export async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to the textarea fallback (e.g. permission denied).
    }
  }
  const area = document.createElement('textarea');
  area.value = value;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

// The built-in PDF fonts only cover Latin-1, so typographic characters are
// mapped to plain equivalents and anything else unsupported is replaced.
function pdfSafe(value) {
  return String(value ?? '')
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u00B7]/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\t/g, '    ')
    .replace(/[^\n\x20-\x7E\u00A1-\u00FF]/gu, '?');
}

const COLORS = {
  navy: [0, 61, 121],
  ink: [27, 38, 53],
  muted: [86, 102, 122],
  line: [229, 234, 240],
  gold: [255, 183, 0],
  [STATUS.PASS]: { fg: [21, 128, 61], bg: [237, 250, 242] },
  [STATUS.WARNING]: { fg: [138, 90, 0], bg: [254, 248, 231] },
  [STATUS.ISSUE]: { fg: [185, 28, 28], bg: [254, 242, 242] },
  [STATUS.NA]: { fg: [86, 102, 122], bg: [241, 245, 249] },
};

/** Generates and downloads the PDF report. */
export async function downloadPdfReport(entry, text = entry.text) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const CW = W - M * 2;
  let y = M;

  const ensure = (h) => {
    if (y + h > H - M) {
      doc.addPage();
      y = M;
    }
  };
  const write = (value, { size = 10, style = 'normal', color = COLORS.ink, indent = 0, gap = 4, lineHeight = 1.4 } = {}) => {
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const linesOut = doc.splitTextToSize(pdfSafe(value), CW - indent);
    const lh = size * lineHeight;
    for (const line of linesOut) {
      ensure(lh);
      doc.text(line, M + indent, y + size);
      y += lh;
    }
    y += gap;
  };
  const rule = () => {
    ensure(12);
    doc.setDrawColor(...COLORS.line);
    doc.setLineWidth(1);
    doc.line(M, y + 4, W - M, y + 4);
    y += 14;
  };

  // Header band
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, W, 64, 'F');
  doc.setFillColor(...COLORS.gold);
  doc.rect(0, 64, W, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('Marketing Compliance Check Report', M, 32);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Marketing Compliance Checker', M, 48);
  y = 92;

  // Meta + overall status
  const status = entry.overallStatus;
  const tone = COLORS[status] || COLORS[STATUS.NA];
  doc.setFillColor(...tone.bg);
  doc.roundedRect(M, y, CW, 46, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.text('OVERALL STATUS', M + 14, y + 18);
  doc.setFontSize(16);
  doc.setTextColor(...tone.fg);
  doc.text(STATUS_TEXT[status], M + 14, y + 37);
  const s = entry.summary;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.ink);
  doc.text(pdfSafe(`Passed ${s.pass}   Warning ${s.warning}   Issue ${s.issue}   N/A ${s.na}`), W - M - 14, y + 28, { align: 'right' });
  y += 62;

  const meta = [
    ['Check ID', entry.id],
    ['Checked at', formatDateTime(entry.createdAt)],
    ['Input', inputLabel(entry)],
    ['Rules checked', `${s.checked} of ${s.total} active rules`],
    ['Findings', `${s.findings} (${s.issueFindings} issue, ${s.warningFindings} warning)`],
    ['Engine', `${entry.engine?.kind || 'Rule-based'} v${entry.engine?.version || '-'}`],
    ['Review status', REVIEW_LABEL[reviewOf(entry).status]],
    ...(entry.engineOverallStatus ? [['Engine status', `${STATUS_TEXT[entry.engineOverallStatus]} (before manual changes)`]] : []),
  ];
  for (const [k, v] of meta) {
    ensure(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(k, M, y + 10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COLORS.ink);
    doc.text(doc.splitTextToSize(pdfSafe(v), CW - 100)[0], M + 100, y + 10);
    y += 16;
  }
  y += 6;
  write(REVIEW_NOTE, { size: 9, style: 'italic', color: COLORS.muted, gap: 6 });
  rule();

  const review = reviewOf(entry);
  const reviewLog = review.log;
  if (reviewLog.length) {
    write('Review log', { size: 12, style: 'bold', color: COLORS.navy, gap: 6 });
    for (const item of reviewLog) {
      const headline = logHeadline(item);
      write(`${formatDateTime(item.at)} - ${item.author}${headline ? `  ${headline}` : ''}`, { size: 9.5, style: 'bold', gap: 1 });
      if (item.note) write(item.note, { size: 9.5, indent: 12, gap: 6 });
      else y += 4;
    }
    rule();
  }

  write('Rule results', { size: 12, style: 'bold', color: COLORS.navy, gap: 6 });
  for (const r of entry.ruleResults) {
    const shown = review.rules[r.ruleId]?.status || r.status;
    const rt = COLORS[shown] || COLORS[STATUS.NA];
    ensure(40);
    doc.setFillColor(...rt.bg);
    doc.roundedRect(M, y, 62, 16, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...rt.fg);
    doc.text(STATUS_TEXT[shown], M + 31, y + 11, { align: 'center' });
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.ink);
    doc.text(doc.splitTextToSize(pdfSafe(`${r.ruleId}  ${r.ruleName}`), CW - 72)[0], M + 72, y + 12);
    y += 22;
    const manual = manualText(review, r);
    if (manual) write(manual, { size: 9.5, style: 'bold', indent: 72, gap: 3 });
    if ((r.engineStatus ?? r.status) === STATUS.NA || (r.engineStatus ?? r.status) === STATUS.PASS) {
      if (r.summary) write(r.summary, { size: 9.5, color: COLORS.muted, indent: 72, gap: 8 });
      else y += 4;
      continue;
    }
    r.findings.forEach((f, i) => {
      write(`${i + 1}. ${f.title}  [${f.severity === 'ISSUE' ? 'Issue' : 'Warning'}]`, { size: 10, style: 'bold', indent: 72, gap: 2 });
      if (f.matchedText) write(`Text: "${f.matchedText}"`, { size: 9.5, indent: 84, gap: 1 });
      if (f.location) write(`Location: ${locationText(f)}`, { size: 9.5, indent: 84, gap: 1 });
      write(`Reason: ${f.reason}`, { size: 9.5, indent: 84, gap: 1 });
      if (f.suggestion) write(`Suggestion: ${f.suggestion}`, { size: 9.5, indent: 84, color: COLORS.navy, gap: 1 });
      y += 6;
    });
    y += 4;
  }

  if (text) {
    rule();
    write('Content checked', { size: 12, style: 'bold', color: COLORS.navy, gap: 6 });
    write(text, { size: 9.5, lineHeight: 1.45 });
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(pdfSafe(`${entry.id} - generated ${formatDateTime(new Date().toISOString())}`), M, H - 24);
    doc.text(`Page ${p} of ${pages}`, W - M, H - 24, { align: 'right' });
  }
  doc.save(`compliance-report-${entry.id}.pdf`);
}
