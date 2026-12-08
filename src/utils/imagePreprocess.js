// Image clean-up before OCR. Tesseract reads best with dark, sharp text of at
// least ~30 px on a light, even background; marketing images often have small
// print, pale text, or white text on brand-blue. Everything runs on a canvas in
// the browser, so the image never leaves the device.

const TARGET_LONG_SIDE = 2000;
const MAX_LONG_SIDE = 4000;
const MAX_UPSCALE = 3;

/** Scale factor that brings the long side near 2000 px, within sane bounds. */
export function scaleFor(width, height) {
  const long = Math.max(width, height);
  if (!long) return 1;
  if (long > MAX_LONG_SIDE) return MAX_LONG_SIDE / long;
  return Math.min(MAX_UPSCALE, Math.max(1, TARGET_LONG_SIDE / long));
}

function percentile(hist, total, p) {
  const target = total * p;
  let seen = 0;
  for (let v = 0; v < 256; v += 1) {
    seen += hist[v];
    if (seen >= target) return v;
  }
  return 255;
}

/**
 * Grayscale, contrast stretch, invert when the background is dark, then a mild
 * sharpen. Works in place on RGBA pixels and returns what it did.
 */
export function enhancePixels(rgba, width, height) {
  const n = width * height;
  const gray = new Uint8ClampedArray(n);
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i += 1) {
    const o = i * 4;
    // Transparent pixels count as white paper.
    const a = rgba[o + 3] / 255;
    const y = 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
    const v = Math.round(y * a + 255 * (1 - a));
    gray[i] = v;
    hist[v] += 1;
  }

  // Ignore the darkest and brightest 1% so a few specks do not limit the stretch.
  const lo = percentile(hist, n, 0.01);
  const hi = percentile(hist, n, 0.99);
  const range = Math.max(1, hi - lo);
  const median = percentile(hist, n, 0.5);
  const inverted = median < 128;
  for (let i = 0; i < n; i += 1) {
    let v = ((gray[i] - lo) * 255) / range;
    if (inverted) v = 255 - v;
    gray[i] = v;
  }

  // Unsharp mask with a 3x3 box blur, at half strength to avoid halo noise.
  const out = new Uint8ClampedArray(n);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          sum += gray[yy * width + xx];
          count += 1;
        }
      }
      const i = y * width + x;
      out[i] = gray[i] + 0.5 * (gray[i] - sum / count);
    }
  }

  for (let i = 0; i < n; i += 1) {
    const o = i * 4;
    rgba[o] = out[i];
    rgba[o + 1] = out[i];
    rgba[o + 2] = out[i];
    rgba[o + 3] = 255;
  }
  return { inverted, contrast: { lo, hi }, stretched: gray };
}

/**
 * Otsu's method: the gray level that best splits a histogram into two classes.
 * When an empty gap between the classes gives the same split for many levels,
 * the middle of the gap is returned rather than its lower edge.
 */
export function otsuThreshold(hist, total) {
  let sumAll = 0;
  for (let v = 0; v < 256; v += 1) sumAll += v * hist[v];
  let sumBack = 0;
  let weightBack = 0;
  let first = 127;
  let last = 127;
  let bestVar = -1;
  for (let t = 0; t < 256; t += 1) {
    weightBack += hist[t];
    sumBack += t * hist[t];
    if (!weightBack) continue;
    const weightFore = total - weightBack;
    if (!weightFore) break;
    const diff = sumBack / weightBack - (sumAll - sumBack) / weightFore;
    const between = weightBack * weightFore * diff * diff;
    if (between > bestVar * (1 + 1e-9)) {
      bestVar = between;
      first = t;
      last = t;
    } else if (between >= bestVar * (1 - 1e-9)) {
      last = t;
    }
  }
  return Math.round((first + last) / 2);
}

/**
 * Turns the contrast-stretched gray image (dark text on light, before
 * sharpening) into pure black and white, written into `rgba`. On a busy photo
 * or texture this drops the background, which Tesseract otherwise reads as
 * stray letters. The cut sits halfway between Otsu's threshold and the mean of
 * the dark class: text is the darkest thing left after enhancement, while
 * textured backgrounds sit close to Otsu's threshold.
 */
export function binarizePixels(gray, rgba) {
  const n = gray.length;
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i += 1) hist[gray[i]] += 1;
  const otsu = otsuThreshold(hist, n);
  let darkSum = 0;
  let darkCount = 0;
  for (let v = 0; v <= otsu; v += 1) {
    darkSum += v * hist[v];
    darkCount += hist[v];
  }
  const darkMean = darkCount ? darkSum / darkCount : 0;
  const threshold = Math.round((otsu + darkMean) / 2);
  for (let i = 0; i < n; i += 1) {
    const o = i * 4;
    const v = gray[i] > threshold ? 255 : 0;
    rgba[o] = v;
    rgba[o + 1] = v;
    rgba[o + 2] = v;
    rgba[o + 3] = 255;
  }
  return { threshold };
}

const toPng = (canvas) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The image could not be prepared for OCR.'))), 'image/png'),
  );

/** Returns PNG blobs of the enhanced and the black-and-white image, plus what was changed. */
export async function preprocessImage(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = scaleFor(bitmap.width, bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, width, height);
    const image = ctx.getImageData(0, 0, width, height);
    const { stretched, ...info } = enhancePixels(image.data, width, height);
    ctx.putImageData(image, 0, 0);
    const blob = await toPng(canvas);
    const { threshold } = binarizePixels(stretched, image.data);
    ctx.putImageData(image, 0, 0);
    const binaryBlob = await toPng(canvas);
    return { blob, binaryBlob, threshold, scale, ...info };
  } finally {
    bitmap.close?.();
  }
}
