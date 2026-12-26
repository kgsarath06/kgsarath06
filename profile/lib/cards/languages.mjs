import { buildEmbeddedFontCss } from '../font.mjs';
import {
  asciiSafe,
  buildCardShell,
  buildSvgDocument,
  escapeXml,
  fmt,
  sampleBadge,
} from '../svg-utils.mjs';

const WIDTH = 630;
const HEIGHT = 360;

function allocateHundred(rawLanguages) {
  const cleaned = rawLanguages
    .filter((l) => l && (Number(l.percent) > 0 || Number(l.size) > 0))
    .slice(0, 6);

  if (cleaned.length === 0) {
    return [{ name: 'None', percent: 100, count: 100 }];
  }

  const total = cleaned.reduce((acc, l) => acc + (Number(l.percent) || Number(l.size) || 0), 0);
  const exact = cleaned.map((l) => {
    const share = ((Number(l.percent) || Number(l.size) || 0) / total) * 100;
    return { name: asciiSafe(l.name), share, floor: Math.floor(share), frac: share - Math.floor(share) };
  });

  let assigned = exact.reduce((acc, item) => acc + item.floor, 0);
  const order = exact
    .map((item, idx) => ({ idx, frac: item.frac }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; assigned < 100; i += 1) {
    exact[order[i % order.length].idx].floor += 1;
    assigned += 1;
  }

  return exact.map((item) => ({
    name: item.name,
    percent: Math.round(item.share),
    count: item.floor,
  }));
}

export async function renderLanguagesCard({ data, palette }) {
  const isSample = Boolean(data.isSample);
  const allocated = allocateHundred(Array.isArray(data.languages) ? data.languages : []);

  const boldChars = `LANGUAGES 1% ${allocated.map((l) => `${l.count}%`).join(' ')} ${isSample ? 'SAMPLE DATA' : ''}`;
  const regularChars = `${allocated.map((l) => l.name).join(' ')} 1 square = 1%`;

  const fontCss = await buildEmbeddedFontCss({
    regularText: regularChars,
    boldText: boldChars,
  });

  // 10x10 waffle grid
  const sq = 20;
  const gap = 4;
  const gridX = 36;
  const gridY = 82;

  const cellColors = [];
  allocated.forEach((lang, idx) => {
    const color = palette.languageShades[idx % palette.languageShades.length];
    for (let c = 0; c < lang.count; c += 1) {
      cellColors.push({ color, langIdx: idx });
    }
  });

  const gridRects = [];
  const waveCss = [];

  for (let i = 0; i < 100; i += 1) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const x = gridX + col * (sq + gap);
    const y = gridY + row * (sq + gap);
    const color = cellColors[i]?.color || palette.empty;
    const wave = Math.floor(i / 5); // 0..19 CSS animation groups
    gridRects.push(`<rect class="wf-sq w-${wave}" x="${fmt(x)}" y="${fmt(y)}" width="${sq}" height="${sq}" rx="4" fill="${color}"/>`);
  }

  for (let w = 0; w < 20; w += 1) {
    const startPct = 3 + w * 1.45;
    const peakPct = startPct + 2.5;
    const settlePct = startPct + 4.2;
    waveCss.push(`@keyframes wfIn${w} {
  0%, ${fmt(startPct, 1)}% { opacity: 0.14; transform: scale(0.45); }
  ${fmt(peakPct, 1)}% { opacity: 1; transform: scale(1.1); }
  ${fmt(settlePct, 1)}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0.14; transform: scale(0.45); }
}
.w-${w} { animation: wfIn${w} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`);
  }

  // Right legend
  const legX = 308;
  const legY = 98;
  const legGap = 36;
  const legendSvg = allocated.map((lang, idx) => {
    const color = palette.languageShades[idx % palette.languageShades.length];
    const y = legY + idx * legGap;
    const label = lang.name.length > 15 ? `${lang.name.slice(0, 14)}.` : lang.name;
    const pctText = `${lang.count}%`;
    return `<g class="leg-row lg-${idx}" transform="translate(${legX}, ${y})">
  <rect width="16" height="16" rx="4" fill="${color}"/>
  <text x="28" y="13" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="400" fill="${palette.text}">${escapeXml(label)}</text>
  <text x="282" y="13" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="700" fill="${palette.text}">${escapeXml(pctText)}</text>
</g>`;
  }).join('\n');

  const legCss = allocated.map((_, idx) => {
    const startPct = 6 + idx * 4;
    return `@keyframes legIn${idx} {
  0%, ${fmt(startPct, 1)}% { opacity: 0; transform: translateX(8px); }
  ${fmt(startPct + 6, 1)}%, 88% { opacity: 1; transform: translateX(0px); }
  94%, 100% { opacity: 0; transform: translateX(6px); }
}
.lg-${idx} { animation: legIn${idx} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`;
  }).join('\n');

  const body = `
${buildCardShell({ width: WIDTH, height: HEIGHT, palette })}
<g>
  <rect x="28" y="26" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <rect x="44" y="26" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
  <text x="68" y="37" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="700" fill="${palette.text}" letter-spacing="0.8">LANGUAGES</text>
  ${isSample ? sampleBadge(WIDTH - 124, 21, palette) : `<text x="${WIDTH - 28}" y="37" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="400" fill="${palette.muted}">1 square = 1%</text>`}
  <line x1="28" y1="56" x2="${WIDTH - 28}" y2="56" stroke="${palette.border}" stroke-width="1"/>
</g>
<g id="waffle-grid">
  ${gridRects.join('\n  ')}
</g>
<g id="legend">
  ${legendSvg}
</g>
<text x="36" y="340" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="400" fill="${palette.muted}">1 square = 1%</text>
`;

  const css = `
.wf-sq {
  transform-box: fill-box;
  transform-origin: center;
}
.leg-row {
  transform-box: fill-box;
  transform-origin: left center;
}
${waveCss.join('\n')}
${legCss}
@media (prefers-reduced-motion: reduce) {
  .wf-sq, .leg-row { opacity: 1 !important; transform: none !important; }
}
`;

  return {
    width: WIDTH,
    height: HEIGHT,
    svg: buildSvgDocument({
      width: WIDTH,
      height: HEIGHT,
      title: `Top Languages${isSample ? ' (Sample Data)' : ''}`,
      fontCss,
      css,
      body,
    }),
  };
}
