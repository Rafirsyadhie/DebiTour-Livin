// Pure helpers for turning a PDF page's text layer into plain text. Kept free
// of PDF.js imports so they can be unit tested in Node.

const ALNUM = /[\p{L}\p{N}]/gu;
const alnumCount = (s) => (s.match(ALNUM) || []).length;

// A page needs at least this many letters and digits in its text layer to be
// taken as text; fewer means a scan or a design exported as one picture.
export const MIN_PAGE_CHARS = 20;

/**
 * Joins PDF.js text items into lines. A line ends where PDF.js marks hasEOL;
 * a vertical jump of more than 1.8 line heights (or an empty line) starts a
 * new paragraph, shown as a blank line.
 */
export function textFromItems(items) {
  const lines = [];
  let text = '';
  let y = null;
  let height = 0;
  const close = () => {
    lines.push({ text: text.replace(/\s+/g, ' ').trim(), y, height });
    text = '';
    y = null;
    height = 0;
  };
  for (const item of items || []) {
    if (typeof item?.str !== 'string') continue;
    if (item.str) {
      const itemY = item.transform?.[5];
      const itemH = Math.abs(item.transform?.[3] ?? 0) || item.height || 0;
      if (!text) y = typeof itemY === 'number' ? itemY : null;
      height = Math.max(height, itemH);
      text += item.str;
    }
    if (item.hasEOL) close();
  }
  if (text) close();

  let out = '';
  let prev = null;
  for (const line of lines) {
    if (!line.text) {
      if (prev) prev = { ...prev, gap: true };
      continue;
    }
    if (prev) {
      const jump = prev.y != null && line.y != null ? Math.abs(prev.y - line.y) : 0;
      const lineHeight = Math.max(prev.height, line.height, 1);
      out += prev.gap || jump > lineHeight * 1.8 ? '\n\n' : '\n';
    }
    out += line.text;
    prev = line;
  }
  return out;
}

/**
 * True when a text layer holds real words. Fonts without a Unicode map come
 * out as symbols or U+FFFD; those pages are better read with OCR.
 */
export function isReadableText(text) {
  const compact = (text || '').replace(/\s/g, '');
  const alnum = alnumCount(compact);
  if (alnum < MIN_PAGE_CHARS) return false;
  const broken = (compact.match(/[�\u0000-\u001F]/g) || []).length;
  return alnum / compact.length >= 0.5 && broken / compact.length <= 0.05;
}
