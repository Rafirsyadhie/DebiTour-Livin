// Turns Tesseract's word-level result into clean text. Busy backgrounds make
// Tesseract "read" textures as short runs of symbols and letters; those come
// back with low confidence and few real characters, so they are dropped here.

const ALNUM = /[\p{L}\p{N}]/gu;

// A word below this confidence is dropped when it is also short or mostly symbols.
const WEAK_WORD = 60;
// A line is dropped when its words average below this confidence...
const WEAK_LINE = 55;
// ...or when less than this share of its characters are letters or digits.
const MIN_ALNUM_SHARE = 0.6;

// A line with fewer letters and digits than this needs SURE_LINE confidence.
const SHORT_LINE = 3;
const SURE_LINE = 90;
// Symbols that carry meaning for the rules even when they stand alone at the
// end of a line ("Bunga 4 %", "Untung !").
const MEANINGFUL_SYMBOL = /^[%*!?]+$/;

const alnumCount = (s) => (s.match(ALNUM) || []).length;

function isNoiseWord(word) {
  const text = word.text.trim();
  if (!text) return true;
  if (word.confidence >= WEAK_WORD) return false;
  const alnum = alnumCount(text);
  return alnum < 3 || alnum / text.length < 0.7;
}

// Texture read as "|", "«," or "." tends to sit at the ends of real lines.
function isEdgeSymbol(word) {
  const text = word.text.trim();
  if (alnumCount(text)) return false;
  return !(MEANINGFUL_SYMBOL.test(text) && word.confidence >= WEAK_WORD);
}

function trimEdgeSymbols(words) {
  let start = 0;
  let end = words.length;
  while (start < end && isEdgeSymbol(words[start])) start += 1;
  while (end > start && isEdgeSymbol(words[end - 1])) end -= 1;
  return words.slice(start, end);
}

/**
 * Builds text from Tesseract blocks, keeping line breaks and blank lines
 * between paragraphs. Returns { text, confidence, dropped } where confidence
 * is the character-weighted mean of the kept words and dropped counts the
 * words left out.
 */
export function textFromBlocks(blocks) {
  const paragraphs = [];
  let weighted = 0;
  let chars = 0;
  let dropped = 0;
  for (const block of blocks || []) {
    for (const paragraph of block.paragraphs || []) {
      const lines = [];
      for (const line of paragraph.lines || []) {
        const words = (line.words || []).filter((w) => w.text?.trim());
        const kept = trimEdgeSymbols(words.filter((w) => !isNoiseWord(w)));
        const text = kept.map((w) => w.text.trim()).join(' ');
        const len = kept.reduce((sum, w) => sum + w.text.trim().length, 0);
        const conf = len ? kept.reduce((sum, w) => sum + w.confidence * w.text.trim().length, 0) / len : 0;
        const nonSpace = text.replace(/\s/g, '').length;
        const alnum = alnumCount(text);
        if (!len || conf < WEAK_LINE || alnum / nonSpace < MIN_ALNUM_SHARE || (alnum < SHORT_LINE && conf < SURE_LINE)) {
          dropped += words.length;
          continue;
        }
        dropped += words.length - kept.length;
        weighted += conf * len;
        chars += len;
        lines.push(text);
      }
      if (lines.length) paragraphs.push(lines.join('\n'));
    }
  }
  return { text: paragraphs.join('\n\n'), confidence: chars ? weighted / chars : null, dropped };
}

/**
 * Fixes misreads that matter to the compliance rules. Tesseract often reads the
 * asterisk of a footnote ("*Syarat dan ketentuan berlaku") as an opening
 * quote; an opening quote at the start of a line with no closing quote after
 * it is taken to be an asterisk.
 */
export function fixCommonMisreads(text) {
  return text
    .split('\n')
    .map((line) => line.replace(/^(\s*)[“"„«](?=\S)(?![^\n]*[”"»])/u, '$1*'))
    .join('\n');
}
