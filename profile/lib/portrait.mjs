import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function estimateCornerBg(data, width, height, channels) {
  const corners = [
    [0, 0],
    [width - 3, 0],
    [0, height - 3],
    [width - 3, height - 3],
  ];
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  for (const [cx, cy] of corners) {
    for (let dy = 0; dy < 3; dy += 1) {
      for (let dx = 0; dx < 3; dx += 1) {
        const px = Math.min(width - 1, Math.max(0, cx + dx));
        const py = Math.min(height - 1, Math.max(0, cy + dy));
        const idx = (py * width + px) * channels;
        const a = channels >= 4 ? data[idx + 3] : 255;
        if (a < 64) continue;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        count += 1;
      }
    }
  }

  if (count === 0) {
    return { r: 255, g: 255, b: 255, transparent: true };
  }
  return {
    r: rSum / count,
    g: gSum / count,
    b: bSum / count,
    transparent: false,
  };
}

function quantile(sorted, q) {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export async function loadPortraitGrid(photoPath, gridSize = 40, cropOverride = null) {
  const rawInput = await readFile(photoPath);
  const meta = await sharp(rawInput).metadata();
  const srcW = meta.width || gridSize;
  const srcH = meta.height || gridSize;

  let extractRegion;
  if (cropOverride && Number.isFinite(cropOverride.width) && Number.isFinite(cropOverride.height)) {
    extractRegion = {
      left: Math.max(0, Math.floor(cropOverride.left || 0)),
      top: Math.max(0, Math.floor(cropOverride.top || 0)),
      width: Math.min(srcW, Math.floor(cropOverride.width)),
      height: Math.min(srcH, Math.floor(cropOverride.height)),
    };
  } else {
    const size = Math.min(srcW, srcH);
    const left = Math.floor((srcW - size) / 2);
    const top = Math.floor((srcH - size) * 0.15);
    extractRegion = { left, top, width: size, height: size };
  }

  const { data, info } = await sharp(rawInput)
    .extract(extractRegion)
    .resize(gridSize, gridSize, { fit: 'cover', kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const ch = info.channels;
  const total = w * h;
  const bgColor = estimateCornerBg(data, w, h, ch);
  const bgSum = bgColor.r + bgColor.g + bgColor.b;
  const threshold = bgSum < 45 ? 6 : 42;

  // Border flood-fill so only exterior plain background becomes empty squares (-1)
  const isBg = new Uint8Array(total);
  const queue = [];

  const maybeSeed = (x, y) => {
    const pos = y * w + x;
    if (isBg[pos]) return;
    const idx = pos * ch;
    const a = data[idx + 3];
    if (a < 128) {
      isBg[pos] = 1;
      queue.push(pos);
      return;
    }
    if (!bgColor.transparent && colorDist(data[idx], data[idx + 1], data[idx + 2], bgColor.r, bgColor.g, bgColor.b) < threshold) {
      isBg[pos] = 1;
      queue.push(pos);
    }
  };

  for (let x = 0; x < w; x += 1) {
    maybeSeed(x, 0);
    maybeSeed(x, h - 1);
  }
  for (let y = 0; y < h; y += 1) {
    maybeSeed(0, y);
    maybeSeed(w - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const pos = queue[head++];
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0) maybeSeed(x - 1, y);
    if (x < w - 1) maybeSeed(x + 1, y);
    if (y > 0) maybeSeed(x, y - 1);
    if (y < h - 1) maybeSeed(x, y + 1);
  }

  const lums = new Float32Array(total);
  const fgLums = [];

  for (let i = 0; i < total; i += 1) {
    if (isBg[i]) continue;
    const idx = i * ch;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    lums[i] = lum;
    fgLums.push(lum);
  }

  fgLums.sort((a, b) => a - b);
  const lo = quantile(fgLums, 0.05);
  const hi = quantile(fgLums, 0.95);
  const span = Math.max(1, hi - lo);

  // Normalized luminance grid: -1 for background, 0..6 (0 = darkest, 6 = brightest)
  const cells = new Int8Array(total);
  for (let i = 0; i < total; i += 1) {
    if (isBg[i]) {
      cells[i] = -1;
      continue;
    }
    const norm = Math.max(0, Math.min(1, (lums[i] - lo) / span));
    const bucket = Math.min(6, Math.max(0, Math.floor(norm * 6.999)));
    cells[i] = bucket;
  }

  return { width: w, height: h, cells };
}

export function shadeForPortraitCell(normBucket, palette) {
  if (normBucket < 0) return palette.empty;
  // Light mode: dark luminance -> darker accent shade (index 6 = darkest)
  // Dark mode: bright luminance -> brighter accent shade (index 6 = brightest)
  const shadeIndex = palette.isDark ? normBucket : (6 - normBucket);
  return palette.portraitShades[Math.min(6, Math.max(0, shadeIndex))];
}
