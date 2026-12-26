import { buildEmbeddedFontCss } from '../font.mjs';
import { renderNameBitmap } from '../pixel-font.mjs';
import { shadeForPortraitCell } from '../portrait.mjs';
import {
  asciiSafe,
  buildCardShell,
  buildSvgDocument,
  escapeXml,
  fmt,
  seededRandom,
  wrapText,
} from '../svg-utils.mjs';

const WIDTH = 1280;
const HEIGHT = 420;

export async function renderHeaderCard({ config, palette, portrait }) {
  const username = asciiSafe(config.username || 'dev');
  const handleText = `@${username}`;
  const rawName = asciiSafe(config.name || username).slice(0, 8);
  const roleLines = wrapText(asciiSafe(config.role || ''), 68, 2);
  const locationText = asciiSafe(config.location || '');

  const fontCss = await buildEmbeddedFontCss({
    regularText: [...roleLines, locationText].join(' '),
    boldText: `${handleText} ${rawName}`,
  });

  // Left: 40x40 rounded-square portrait grid
  const pCols = portrait.width;
  const pRows = portrait.height;
  const pPitch = 9;
  const pSize = 7.2;
  const pStartX = 36;
  const pStartY = 30;

  // Frame around portrait
  const portraitFrame = `<rect x="${pStartX - 10}" y="${pStartY - 10}" width="${pCols * pPitch + 18}" height="${pRows * pPitch + 18}" rx="12" fill="${palette.tileBg}" stroke="${palette.border}" stroke-width="1"/>`;

  const portraitRects = [];
  for (let y = 0; y < pRows; y += 1) {
    for (let x = 0; x < pCols; x += 1) {
      const bucket = portrait.cells[y * pCols + x];
      const fill = shadeForPortraitCell(bucket, palette);
      const diag = Math.floor((x + y) / 4); // 0..19 buckets for compact CSS
      const cls = bucket < 0 ? 'p-empty' : `p-sq pd-${diag}`;
      const rx = pStartX + x * pPitch;
      const ry = pStartY + y * pPitch;
      portraitRects.push(`<rect class="${cls}" x="${fmt(rx)}" y="${fmt(ry)}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}"/>`);
    }
  }

  // Right: Name in 5x7 pixel font on contribution-style grid of squares
  const gCols = 49;
  const gRows = 11;
  const gPitch = 16.3;
  const gSize = 12.8;
  const gStartX = 438;
  const gStartY = 98;
  const gridW = (gCols - 1) * gPitch + gSize;
  const gridH = (gRows - 1) * gPitch + gSize;

  const bitmap = renderNameBitmap(rawName, gCols, gRows);
  const rng = seededRandom(1337 + rawName.length * 97);

  const bgGridRects = [];
  const nameClipRects = [];
  const nameRects = [];

  for (let y = 0; y < gRows; y += 1) {
    for (let x = 0; x < gCols; x += 1) {
      const px = gStartX + x * gPitch;
      const py = gStartY + y * gPitch;
      const key = `${x},${y}`;
      const isName = bitmap.onSet.has(key);

      // Base empty square
      bgGridRects.push(`<rect x="${fmt(px)}" y="${fmt(py)}" width="${gSize}" height="${gSize}" rx="3" fill="${palette.empty}"/>`);

      // Random contribution overlay present at the start of the cycle (0% -> ~14%)
      const r = rng();
      if (r < 0.42) {
        const level = r < 0.16 ? 1 : r < 0.29 ? 2 : r < 0.37 ? 3 : 4;
        const fill = palette.squares[level];
        bgGridRects.push(`<rect class="rand-sq" x="${fmt(px)}" y="${fmt(py)}" width="${gSize}" height="${gSize}" rx="3" fill="${fill}"/>`);
      }

      if (isName) {
        const colBucket = Math.min(15, Math.floor((x / Math.max(1, gCols - 1)) * 15.99));
        // Resting state is lit name color
        nameRects.push(`<rect class="name-sq nc-${colBucket}" x="${fmt(px)}" y="${fmt(py)}" width="${gSize}" height="${gSize}" rx="3" fill="${palette.accentStrong}"/>`);
        nameClipRects.push(`<rect x="${fmt(px)}" y="${fmt(py)}" width="${gSize}" height="${gSize}" rx="3"/>`);
      }
    }
  }

  // Diagonal CSS classes for portrait ripple (0..19)
  const diagCss = [];
  for (let d = 0; d <= 19; d += 1) {
    const startPct = 2 + d * 0.9; // 2% .. 19.1%
    const peakPct = startPct + 2.5;
    const settlePct = startPct + 4.5;
    diagCss.push(`@keyframes pIn${d} {
  0% { opacity: 0; transform: scale(0.3); }
  ${fmt(startPct, 1)}% { opacity: 0; transform: scale(0.3); }
  ${fmt(peakPct, 1)}% { opacity: 1; transform: scale(1.12); }
  ${fmt(settlePct, 1)}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0; transform: scale(0.4); }
}
.pd-${d} { animation: pIn${d} 13s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`);
  }

  // Column-based CSS classes for left-to-right name light-up (0..15)
  const nameCss = [];
  for (let c = 0; c <= 15; c += 1) {
    const sPct = 14 + c * 1.1; // 14% .. 30.5%
    const pPct = sPct + 2.2;
    const stPct = sPct + 4.2;
    nameCss.push(`@keyframes nIn${c} {
  0%, ${fmt(sPct, 1)}% { opacity: 0; transform: scale(0.35); }
  ${fmt(pPct, 1)}% { opacity: 1; transform: scale(1.15); }
  ${fmt(stPct, 1)}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0; transform: scale(0.35); }
}
.nc-${c} { animation: nIn${c} 13s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`);
  }

  const sweepColor = palette.isDark ? '#FFFFFF' : '#FFF6F4';
  const defs = `
  <clipPath id="name-clip">
    ${nameClipRects.join('\n    ')}
  </clipPath>
  <linearGradient id="sweep-grad" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="${sweepColor}" stop-opacity="0"/>
    <stop offset="50%" stop-color="${sweepColor}" stop-opacity="${palette.isDark ? '0.68' : '0.82'}"/>
    <stop offset="100%" stop-color="${sweepColor}" stop-opacity="0"/>
  </linearGradient>`;

  const roleSvg = roleLines
    .map((line, i) => `<text class="meta-line" x="${gStartX}" y="${308 + i * 26}" font-family="'JetBrains Mono', monospace" font-size="16" font-weight="400" fill="${palette.text}">${escapeXml(line)}</text>`)
    .join('\n');

  const locY = roleLines.length > 1 ? 366 : 344;
  // Tiny square pin icon
  const pinSvg = `<g class="meta-line" transform="translate(${gStartX}, ${locY - 12})">
    <rect x="2" y="1" width="10" height="10" rx="2" fill="none" stroke="${palette.accent}" stroke-width="1.8"/>
    <rect x="5" y="4" width="4" height="4" rx="1" fill="${palette.accent}"/>
    <rect x="5.5" y="11" width="3" height="3" rx="0.8" fill="${palette.accent}"/>
  </g>
  <text class="meta-line" x="${gStartX + 22}" y="${locY}" font-family="'JetBrains Mono', monospace" font-size="13.5" font-weight="400" fill="${palette.muted}">${escapeXml(locationText)}</text>`;

  // Top-right micro square decoration
  const cornerSq = [0, 1, 2, 3, 4]
    .map((i) => `<rect x="${1169 + i * 16}" y="46" width="11" height="11" rx="2.5" fill="${palette.squares[i]}"/>`)
    .join('\n  ');

  const body = `
${buildCardShell({ width: WIDTH, height: HEIGHT, palette })}
${portraitFrame}
<g id="portrait-grid">
  ${portraitRects.join('\n  ')}
</g>
<g class="handle-row">
  <rect x="${gStartX}" y="46" width="10" height="10" rx="2.5" fill="${palette.accent}"/>
  <text x="${gStartX + 18}" y="56" font-family="'JetBrains Mono', monospace" font-size="13.5" font-weight="700" fill="${palette.muted}" letter-spacing="0.4">${escapeXml(handleText)}</text>
</g>
<g id="corner-scale">
  ${cornerSq}
</g>
<rect x="${gStartX - 10}" y="${gStartY - 10}" width="${fmt(gridW + 20)}" height="${fmt(gridH + 20)}" rx="12" fill="${palette.tileBg}" stroke="${palette.border}" stroke-width="1"/>
<g id="bg-grid">
  ${bgGridRects.join('\n  ')}
</g>
<g id="name-grid">
  ${nameRects.join('\n  ')}
</g>
<g clip-path="url(#name-clip)">
  <rect class="light-sweep" x="${gStartX - 180}" y="${gStartY - 10}" width="160" height="${fmt(gridH + 20)}" fill="url(#sweep-grad)" opacity="0"/>
</g>
${roleSvg}
${pinSvg}
<line x1="${gStartX - 10}" y1="388" x2="1244" y2="388" stroke="${palette.border}" stroke-width="1"/>
`;

  const css = `
.p-sq, .name-sq {
  transform-box: fill-box;
  transform-origin: center;
}
.rand-sq {
  opacity: 0;
  animation: randGraph 13s ease-in-out infinite;
}
@keyframes randGraph {
  0%, 10% { opacity: 1; }
  18%, 92% { opacity: 0; }
  96%, 100% { opacity: 1; }
}
.light-sweep {
  animation: sweepPass 13s ease-in-out infinite;
}
@keyframes sweepPass {
  0%, 34% { transform: translateX(0px); opacity: 0; }
  36% { opacity: 1; }
  54% { transform: translateX(1120px); opacity: 1; }
  56%, 100% { transform: translateX(1120px); opacity: 0; }
}
.meta-line, .handle-row {
  animation: metaReveal 13s ease-out infinite;
}
@keyframes metaReveal {
  0%, 20% { opacity: 0; transform: translateY(6px); }
  28%, 88% { opacity: 1; transform: translateY(0px); }
  94%, 100% { opacity: 0; transform: translateY(4px); }
}
${diagCss.join('\n')}
${nameCss.join('\n')}
@media (prefers-reduced-motion: reduce) {
  .rand-sq, .light-sweep { display: none !important; }
  .p-sq, .name-sq, .meta-line, .handle-row { opacity: 1 !important; transform: none !important; }
}
`;

  return buildSvgDocument({
    width: WIDTH,
    height: HEIGHT,
    title: `${rawName} (@${username}) GitHub Profile Header`,
    fontCss,
    defs,
    css,
    body,
  });
}
