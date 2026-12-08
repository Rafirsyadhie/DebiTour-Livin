import test from 'node:test';
import assert from 'node:assert/strict';
import { fixCommonMisreads, textFromBlocks } from './ocrText.js';

const w = (text, confidence) => ({ text, confidence });
const page = (...paragraphs) => [{ paragraphs: paragraphs.map((lines) => ({ lines: lines.map((words) => ({ words })) })) }];

test('confident lines are kept, with paragraphs separated by a blank line', () => {
  const blocks = page(
    [[w('Kartu', 95), w('Kredit', 94)], [w('Mandiri', 96)]],
    [[w('Diskon', 93), w('30%', 91)]],
  );
  const { text, confidence, dropped } = textFromBlocks(blocks);
  assert.equal(text, 'Kartu Kredit\nMandiri\n\nDiskon 30%');
  assert.ok(confidence > 90);
  assert.equal(dropped, 0);
});

test('texture read as symbols and short weak words is dropped', () => {
  const blocks = page([
    [w('Mandiri', 93), w('Investasi', 87), w('..', 73), w('«,', 82), w('|', 83)],
    [w('=', 64), w('.', 19), w('LI', 25), w('r', 84), w('a', 25)],
    [w('.', 86), w('L', 87), w('.', 0)],
  ]);
  const { text, dropped } = textFromBlocks(blocks);
  assert.equal(text, 'Mandiri Investasi');
  assert.equal(dropped, 11);
});

test('a confident percent or asterisk at the end of a line stays', () => {
  const { text } = textFromBlocks(page([[w('Bunga', 95), w('4', 92), w('%', 88)], [w('Rp100', 90), w('ribu', 91), w('*', 70)]]));
  assert.equal(text, 'Bunga 4 %\nRp100 ribu *');
});

test('a short line survives only when Tesseract is sure of it', () => {
  assert.equal(textFromBlocks(page([[w('50%', 95)]])).text, '50%');
  assert.equal(textFromBlocks(page([[w('1', 80)]])).text, '');
});

test('an opening quote that starts a footnote is read as an asterisk', () => {
  assert.equal(fixCommonMisreads('Promo\n“Syarat dan ketentuan berlaku.'), 'Promo\n*Syarat dan ketentuan berlaku.');
  assert.equal(fixCommonMisreads('“Untung” kata nasabah'), '“Untung” kata nasabah');
  assert.equal(fixCommonMisreads('"Hemat" setiap hari'), '"Hemat" setiap hari');
});
