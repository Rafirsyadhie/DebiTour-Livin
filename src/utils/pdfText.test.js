import test from 'node:test';
import assert from 'node:assert/strict';
import { isReadableText, textFromItems } from './pdfText.js';

// A PDF.js text item: y grows upward, height is the font size.
const item = (str, y, { size = 12, eol = false } = {}) => ({ str, transform: [size, 0, 0, size, 50, y], height: size, hasEOL: eol });

test('items are joined into lines at hasEOL, and a large vertical gap starts a paragraph', () => {
  const items = [
    item('Kartu ', 700, { size: 32 }),
    item('Kredit', 700, { size: 32, eol: true }),
    item('Diskon hingga 30%', 660, { eol: true }),
    item('di merchant pilihan.', 646, { eol: true }),
    item('*S&K berlaku.', 120, { size: 9 }),
  ];
  assert.equal(textFromItems(items), 'Kartu Kredit\nDiskon hingga 30%\ndi merchant pilihan.\n\n*S&K berlaku.');
});

test('marked-content entries are skipped and an empty line is a paragraph break', () => {
  const items = [
    { type: 'beginMarkedContent' },
    item('Promo  Akhir   Tahun', 700, { eol: true }),
    item('', 686, { eol: true }),
    item('Transfer gratis', 672, { eol: true }),
    { type: 'endMarkedContent' },
  ];
  assert.equal(textFromItems(items), 'Promo Akhir Tahun\n\nTransfer gratis');
});

test('a text layer counts as readable only with enough real letters', () => {
  assert.equal(isReadableText('Bank Mandiri terdaftar dan diawasi oleh OJK.'), true);
  assert.equal(isReadableText('Page 1'), false, 'too few letters: probably a scan with a page number');
  assert.equal(isReadableText('�'.repeat(40) + 'abc'), false, 'font without a Unicode map');
  assert.equal(isReadableText('ÿþ ýü ÿþ ýü ÿþ ýü ÿþ ýü ÿþ ýü ÿþ ýü ÿþ ýü ÿþ ýü ÿþ ýü ÿþ ýü ÿþ ýü'), true, 'letters are letters, even odd ones');
});
