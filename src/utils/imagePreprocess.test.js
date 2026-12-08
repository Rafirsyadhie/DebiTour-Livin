import test from 'node:test';
import assert from 'node:assert/strict';
import { binarizePixels, enhancePixels, otsuThreshold, scaleFor } from './imagePreprocess.js';

function image(width, height, pixel) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = pixel(x, y);
      rgba.set([r, g, b, 255], (y * width + x) * 4);
    }
  }
  return rgba;
}
const grayAt = (rgba, width, x, y) => rgba[(y * width + x) * 4];

test('small images are upscaled toward 2000 px (max 3x), huge ones scaled down', () => {
  assert.equal(scaleFor(500, 300), 3);
  assert.equal(scaleFor(1000, 800), 2);
  assert.equal(scaleFor(2500, 1000), 1);
  assert.equal(scaleFor(8000, 2000), 0.5);
});

test('white text on brand blue is inverted to dark text on a light background', () => {
  const w = 20;
  const h = 10;
  const rgba = image(w, h, (x) => (x >= 8 && x <= 11 ? [255, 255, 255] : [0, 61, 121]));
  const { inverted } = enhancePixels(rgba, w, h);
  assert.equal(inverted, true);
  assert.ok(grayAt(rgba, w, 9, 5) < 40, 'text becomes dark');
  assert.ok(grayAt(rgba, w, 2, 5) > 215, 'background becomes light');
});

test('pale grey text on white is stretched to full contrast and not inverted', () => {
  const w = 20;
  const h = 10;
  const rgba = image(w, h, (x) => (x >= 8 && x <= 11 ? [180, 180, 180] : [235, 235, 235]));
  const { inverted } = enhancePixels(rgba, w, h);
  assert.equal(inverted, false);
  assert.ok(grayAt(rgba, w, 9, 5) < 30);
  assert.ok(grayAt(rgba, w, 2, 5) > 225);
});

test('Otsu puts the threshold in the middle of the gap between two tones', () => {
  const hist = new Uint32Array(256);
  hist[30] = 100;
  hist[200] = 300;
  assert.equal(otsuThreshold(hist, 400), 115);
});

test('black and white keeps dark text, edges included, and drops a textured background', () => {
  // 0-40 = text and its anti-aliased edge, 140-200 = photo texture behind it.
  const gray = Uint8ClampedArray.from([0, 0, 40, 140, 150, 160, 170, 180, 190, 200]);
  const rgba = new Uint8ClampedArray(gray.length * 4);
  binarizePixels(gray, rgba);
  const out = Array.from({ length: gray.length }, (_, i) => rgba[i * 4]);
  assert.deepEqual(out, [0, 0, 0, 255, 255, 255, 255, 255, 255, 255]);
});
