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

  const portraitFrame = `<rect x="${pStartX - 10}" y="${pStartY - 10}" width="${pCols * pPitch + 18}" height="${pRows * pPitch + 18}" rx="12" fill="${palette.tileBg}" stroke="${palette.border}" stroke-width="1"/>`;

  const portraitRects = [];
  for (let y = 0; y < pRows; y += 1) {
    for (let x = 0; x < pCols; x += 1) {
      const bucket = portrait.cells[y * pCols + x];
      const fill = shadeForPortraitCell(bucket, palette);
      const diag = Math.floor((x + y) / 4);
      const cls = bucket < 0 ? 'p-empty' : `p-sq pd-${diag}`;
      const rx = pStartX + x * pPitch;
      const ry = pStartY + y * pPitch;
      portraitRects.push(`<rect class="${cls}" x="${fmt(rx)}" y="${fmt(ry)}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}"/>`);
    }
  }

  // Right: Name in 5x7 pixel font on contribution-style grid of squares
  const isShort = rawName.length <= 3;
  const gCols = isShort ? 38 : 49;
  const gRows = isShort ? 9 : 11;
  const gPitch = isShort ? 20.8 : 16.3;
  const gSize = isShort ? 16.6 : 12.8;
  const gRx = isShort ? 3.5 : 3;
  const gStartX = 438;
  const gStartY = 98;
  const gridW = (gCols - 1) * gPitch + gSize;
  const gridH = (gRows - 1) * gPitch + gSize;

  const bitmap = renderNameBitmap(rawName, gCols, gRows, isShort ? 3 : 1);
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

      bgGridRects.push(`<rect x="${fmt(px)}" y="${fmt(py)}" width="${gSize}" height="${gSize}" rx="${gRx}" fill="${palette.empty}"/>`);

      const r = rng();
      if (r < 0.42) {
        const level = r < 0.16 ? 1 : r < 0.29 ? 2 : r < 0.37 ? 3 : 4;
        const fill = palette.squares[level];
        bgGridRects.push(`<rect class="rand-sq" x="${fmt(px)}" y="${fmt(py)}" width="${gSize}" height="${gSize}" rx="${gRx}" fill="${fill}" opacity="0"/>`);
      }

      if (isName) {
        const colBucket = Math.min(15, Math.floor((x / Math.max(1, gCols - 1)) * 15.99));
        // Resting state is lit name color
        nameRects.push(`<rect class="name-sq nc-${colBucket}" x="${fmt(px)}" y="${fmt(py)}" width="${gSize}" height="${gSize}" rx="${gRx}" fill="${palette.accentStrong}"/>`);
        nameClipRects.push(`<rect x="${fmt(px)}" y="${fmt(py)}" width="${gSize}" height="${gSize}" rx="${gRx}"/>`);
      }
    }
  }

  // Diagonal CSS classes for one-shot portrait ripple
  const diagCss = [];
  for (let d = 0; d <= 19; d += 1) {
    const delay = fmt(0.08 + d * 0.075, 2);
    diagCss.push(`.pd-${d} { animation: pIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s 1 both; }`);
  }

  // Column-based CSS classes for one-shot left-to-right name light-up
  const nameCss = [];
  for (let c = 0; c <= 15; c += 1) {
    const delay = fmt(0.75 + c * 0.065, 2);
    nameCss.push(`.nc-${c} { animation: nIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s 1 both; }`);
  }

  const sweepColor = palette.isDark ? '#FFFFFF' : '#E0F7FF';
  const defs = `
  <clipPath id="name-clip">
    ${nameClipRects.join('\n    ')}
  </clipPath>
  <linearGradient id="sweep-grad" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" stop-color="${sweepColor}" stop-opacity="0"/>
    <stop offset="50%" stop-color="${sweepColor}" stop-opacity="${palette.isDark ? '0.78' : '0.85'}"/>
    <stop offset="100%" stop-color="${sweepColor}" stop-opacity="0"/>
  </linearGradient>`;

  const roleSvg = roleLines
    .map((line, i) => `<text class="meta-line" x="${gStartX}" y="${308 + i * 26}" font-family="'JetBrains Mono', monospace" font-size="16" font-weight="400" fill="${palette.text}">${escapeXml(line)}</text>`)
    .join('\n');

  const locY = roleLines.length > 1 ? 366 : 344;
  const pinSvg = `<g class="meta-line" transform="translate(${gStartX}, ${locY - 12})">
    <rect x="2" y="1" width="10" height="10" rx="2" fill="none" stroke="${palette.accent}" stroke-width="1.8"/>
    <rect x="5" y="4" width="4" height="4" rx="1" fill="${palette.accent}"/>
    <rect x="5.5" y="11" width="3" height="3" rx="0.8" fill="${palette.accent}"/>
  </g>
  <text class="meta-line" x="${gStartX + 22}" y="${locY}" font-family="'JetBrains Mono', monospace" font-size="13.5" font-weight="400" fill="${palette.muted}">${escapeXml(locationText)}</text>`;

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
  <rect x="${gStartX}" y="46" width="10" height="10" rx="2.5" fill="${palette.accentPurple}"/>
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
@keyframes pIn {
  0% { opacity: 0; transform: scale(0.3); }
  58% { opacity: 1; transform: scale(1.12); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes nIn {
  0% { opacity: 0; transform: scale(0.35); }
  55% { opacity: 1; transform: scale(1.15); }
  100% { opacity: 1; transform: scale(1); }
}
.rand-sq {
  animation: randOut 1.4s ease-out 0s 1 forwards;
}
@keyframes randOut {
  0%, 45% { opacity: 0.9; }
  100% { opacity: 0; }
}
.light-sweep {
  animation: sweepOnce 1.1s ease-in-out 1.85s 1 both;
}
@keyframes sweepOnce {
  0% { transform: translateX(0px); opacity: 0; }
  15% { opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translateX(1120px); opacity: 0; }
}
.meta-line, .handle-row {
  animation: metaReveal 0.6s ease-out 1.1s 1 both;
}
@keyframes metaReveal {
  0% { opacity: 0; transform: translateY(6px); }
  100% { opacity: 1; transform: translateY(0px); }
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
