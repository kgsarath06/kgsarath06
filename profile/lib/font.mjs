import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fontDir = path.resolve(__dirname, '..', '..', 'node_modules', '@fontsource', 'jetbrains-mono', 'files');

let fontBuffersPromise = null;
const subsetCache = new Map();

async function loadFontBuffers() {
  if (!fontBuffersPromise) {
    fontBuffersPromise = (async () => {
      const files = await readdir(fontDir);
      const pick = (weight) => {
        const woff2 = files.find((f) => f === `jetbrains-mono-latin-${weight}-normal.woff2`)
          || files.find((f) => f.includes('latin') && f.includes(`-${weight}-normal.woff2`));
        if (woff2) return { file: woff2, format: 'woff2' };
        const woff = files.find((f) => f === `jetbrains-mono-latin-${weight}-normal.woff`)
          || files.find((f) => f.includes('latin') && f.includes(`-${weight}-normal.woff`));
        if (woff) return { file: woff, format: 'woff' };
        throw new Error(`Could not find JetBrains Mono weight ${weight} font file in ${fontDir}`);
      };

      const regMeta = pick(400);
      const boldMeta = pick(700);
      const [regular, bold] = await Promise.all([
        readFile(path.join(fontDir, regMeta.file)),
        readFile(path.join(fontDir, boldMeta.file)),
      ]);

      return {
        400: { buffer: regular, format: regMeta.format },
        700: { buffer: bold, format: boldMeta.format },
      };
    })();
  }
  return fontBuffersPromise;
}

function uniqueSortedChars(text) {
  const set = new Set();
  for (const ch of String(text ?? '')) {
    if (ch === '\n' || ch === '\r' || ch === '\t') continue;
    set.add(ch);
  }
  set.add(' ');
  return [...set].sort().join('');
}

async function getSubsetBase64(weight, chars) {
  const cacheKey = `${weight}:${chars}`;
  if (subsetCache.has(cacheKey)) {
    return subsetCache.get(cacheKey);
  }

  const fonts = await loadFontBuffers();
  const entry = fonts[weight];
  const subsetBuffer = await subsetFont(entry.buffer, chars, {
    targetFormat: entry.format,
  });
  const result = {
    base64: Buffer.from(subsetBuffer).toString('base64'),
    format: entry.format,
  };
  subsetCache.set(cacheKey, result);
  return result;
}

export async function buildEmbeddedFontCss({ regularText = '', boldText = '' } = {}) {
  const rules = [];

  if (String(regularText).trim().length > 0) {
    const chars = uniqueSortedChars(regularText);
    const { base64, format } = await getSubsetBase64(400, chars);
    const mime = format === 'woff2' ? 'font/woff2' : 'font/woff';
    rules.push(`@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  font-display: block;
  src: url(data:${mime};base64,${base64}) format('${format}');
}`);
  }

  if (String(boldText).trim().length > 0) {
    const chars = uniqueSortedChars(boldText);
    const { base64, format } = await getSubsetBase64(700, chars);
    const mime = format === 'woff2' ? 'font/woff2' : 'font/woff';
    rules.push(`@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  font-display: block;
  src: url(data:${mime};base64,${base64}) format('${format}');
}`);
  }

  return rules.join('\n');
}
