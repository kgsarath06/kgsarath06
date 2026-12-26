import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cardsDir = path.join(__dirname, 'cards');
const readmePath = path.join(rootDir, 'README.md');

const EXPECTED_PREFIX_VIEWBOX = [
  ['header-', '0 0 1280 420'],
  ['stats-', '0 0 630 360'],
  ['languages-', '0 0 630 360'],
  ['streak-', '0 0 1280 280'],
  ['projects-heading-', '0 0 1280 72'],
  ['project-', '0 0 630 216'],
  ['link-', '0 0 305 84'],
  ['footer-', '0 0 1280 124'],
];

async function verifySvgs() {
  const files = (await readdir(cardsDir)).filter((f) => f.endsWith('.svg')).sort();
  if (files.length === 0) {
    throw new Error('No SVG files found in profile/cards/');
  }

  const errors = [];
  let totalBytes = 0;

  for (const file of files) {
    const filePath = path.join(cardsDir, file);
    const content = await readFile(filePath, 'utf8');
    const buf = Buffer.from(content, 'utf8');
    totalBytes += buf.length;

    const addErr = (msg) => errors.push(`[${file}] ${msg}`);

    if (!content.trim().startsWith('<svg ')) {
      addErr('Does not start with <svg>');
    }
    if (!content.trim().endsWith('</svg>')) {
      addErr('Does not end with </svg>');
    }

    const vbMatch = content.match(/viewBox="([^"]+)"/);
    if (!vbMatch) {
      addErr('Missing viewBox attribute');
    } else {
      for (const [prefix, expected] of EXPECTED_PREFIX_VIEWBOX) {
        if (file.startsWith(prefix) && vbMatch[1] !== expected) {
          addErr(`Expected viewBox "${expected}", got "${vbMatch[1]}"`);
        }
      }
    }

    if (/<script\b/i.test(content)) addErr('Contains forbidden <script> tag');
    if (/\bon[a-z]+\s*=/i.test(content)) addErr('Contains inline event handler attribute');
    if (/@import\b/i.test(content)) addErr('Contains forbidden @import');
    if (/:hover\b/i.test(content)) addErr('Contains forbidden :hover rule');

    // Allow only xmlns="http://www.w3.org/2000/svg"
    const strippedXmlns = content.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '');
    if (/https?:\/\//i.test(strippedXmlns)) {
      addErr('Contains unexpected external http(s) URL');
    }

    if (/\bNaN\b/.test(content)) addErr('Contains NaN');
    if (/\bundefined\b/.test(content)) addErr('Contains undefined');

    if (!/@font-face\s*\{/.test(content) || !/data:font\/woff2?;base64,/.test(content)) {
      addErr('Missing embedded base64 JetBrains Mono @font-face');
    }
    if (!/prefers-reduced-motion:\s*reduce/.test(content)) {
      addErr('Missing prefers-reduced-motion: reduce rule');
    }

    // Strict XML + SVG rasterization check via sharp
    try {
      const rendered = await sharp(buf).png().toBuffer();
      if (!rendered || rendered.length === 0) {
        addErr('sharp rasterization produced empty PNG buffer');
      }
    } catch (err) {
      addErr(`sharp failed to parse/render SVG: ${err.message}`);
    }
  }

  return { count: files.length, totalBytes, errors };
}

async function verifyReadme() {
  const readme = await readFile(readmePath, 'utf8');
  const errors = [];

  const pictures = [...readme.matchAll(/<picture>([\s\S]*?)<\/picture>/g)];
  if (pictures.length === 0) {
    errors.push('[README.md] No <picture> blocks found');
  }

  const allowedWidths = new Set(['100%', '49%', '23%']);
  const referenced = new Set();

  for (let i = 0; i < pictures.length; i += 1) {
    const block = pictures[i][1];
    if (!/media="\(prefers-color-scheme:\s*dark\)"/.test(block)) {
      errors.push(`[README.md] <picture> #${i + 1} missing dark color-scheme source`);
    }
    if (!/media="\(prefers-color-scheme:\s*light\)"/.test(block)) {
      errors.push(`[README.md] <picture> #${i + 1} missing light color-scheme source`);
    }

    const imgMatch = block.match(/<img\s+([^>]+)>/);
    if (!imgMatch) {
      errors.push(`[README.md] <picture> #${i + 1} missing <img> fallback`);
      continue;
    }

    const attrs = imgMatch[1];
    const altMatch = attrs.match(/alt="([^"]*)"/);
    if (!altMatch || !altMatch[1].trim()) {
      errors.push(`[README.md] <picture> #${i + 1} missing non-empty alt text`);
    }

    const widthMatch = attrs.match(/width="([^"]+)"/);
    if (!widthMatch || !allowedWidths.has(widthMatch[1])) {
      errors.push(`[README.md] <picture> #${i + 1} has unexpected width "${widthMatch?.[1] || ''}"`);
    }

    for (const ref of block.matchAll(/(?:srcset|src)="(profile\/cards\/[^"]+\.svg)"/g)) {
      referenced.add(ref[1]);
    }
  }

  for (const relPath of referenced) {
    try {
      await readFile(path.join(rootDir, relPath));
    } catch {
      errors.push(`[README.md] Referenced card missing on disk: ${relPath}`);
    }
  }

  return { pictures: pictures.length, referenced: referenced.size, errors };
}

async function main() {
  const svgRes = await verifySvgs();
  const readmeRes = await verifyReadme();
  const allErrors = [...svgRes.errors, ...readmeRes.errors];

  console.log(`Checked ${svgRes.count} SVGs (${(svgRes.totalBytes / 1024).toFixed(1)} KB total) and ${readmeRes.pictures} <picture> blocks (${readmeRes.referenced} card refs).`);

  if (allErrors.length > 0) {
    console.error(`Validation failed with ${allErrors.length} error(s):`);
    for (const e of allErrors) {
      console.error(`  - ${e}`);
    }
    process.exit(1);
  }

  console.log('All SVGs and README.md passed validation.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
