import { buildEmbeddedFontCss } from '../font.mjs';
import { renderIcon } from '../icons.mjs';
import {
  asciiSafe,
  buildCardShell,
  buildSvgDocument,
  escapeXml,
  fmt,
} from '../svg-utils.mjs';

const WIDTH = 1280;

export async function renderStackCard({ config, palette }) {
  const tools = (Array.isArray(config.stack) ? config.stack : []).slice(0, 16).map((t) => asciiSafe(t));
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const tileSize = 137;
  const gap = 16;
  const startX = 36;
  const startY = 82;
  const height = startY + rows * tileSize + (rows - 1) * gap + 32;

  const fontCss = await buildEmbeddedFontCss({
    regularText: tools.join(' '),
    boldText: `STACK TECH TOOLKIT ${tools.length} TOOLS`,
  });

  const tilesSvg = tools.map((tool, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (tileSize + gap);
    const y = startY + row * (tileSize + gap);
    const label = tool.length > 13 ? `${tool.slice(0, 12)}.` : tool;
    const iconSvg = renderIcon(tool, {
      x: 46.5,
      y: 28,
      size: 44,
      color: idx % 3 === 0 ? palette.accentStrong : palette.text,
    });
    const accentDot = palette.squares[1 + (idx % 4)];

    return `<g class="tile t-${idx}" transform="translate(${fmt(x)}, ${fmt(y)})">
  <rect width="${tileSize}" height="${tileSize}" rx="12" fill="${palette.tileBg}" stroke="${palette.border}" stroke-width="1"/>
  <rect x="${tileSize - 18}" y="12" width="6" height="6" rx="1.5" fill="${accentDot}"/>
  ${iconSvg}
  <text x="${tileSize / 2}" y="106" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="12.5" font-weight="400" fill="${palette.text}">${escapeXml(label)}</text>
</g>`;
  }).join('\n');

  const tileCss = tools.map((_, idx) => {
    const startPct = 3 + idx * 1.65;
    const midPct = startPct + 2.6;
    const endPct = startPct + 4.4;
    return `@keyframes flipIn${idx} {
  0%, ${fmt(startPct, 1)}% { opacity: 0; transform: translate(${fmt(startX + (idx % cols) * (tileSize + gap))}, ${fmt(startY + Math.floor(idx / cols) * (tileSize + gap))}) scaleX(0.08); }
  ${fmt(midPct, 1)}% { opacity: 1; transform: translate(${fmt(startX + (idx % cols) * (tileSize + gap))}, ${fmt(startY + Math.floor(idx / cols) * (tileSize + gap))}) scaleX(1.04); }
  ${fmt(endPct, 1)}%, 88% { opacity: 1; transform: translate(${fmt(startX + (idx % cols) * (tileSize + gap))}, ${fmt(startY + Math.floor(idx / cols) * (tileSize + gap))}) scaleX(1); }
  94%, 100% { opacity: 0; transform: translate(${fmt(startX + (idx % cols) * (tileSize + gap))}, ${fmt(startY + Math.floor(idx / cols) * (tileSize + gap))}) scaleX(0.08); }
}`;
  });

  // Note: SVG CSS transform overrides attribute translate() in some renderers if mixed.
  // Safer cross-browser pattern: wrap positioned <g transform="translate(...)"> around inner animated <g class="tile-inner">.
  const safeTilesSvg = tools.map((tool, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (tileSize + gap);
    const y = startY + row * (tileSize + gap);
    const label = tool.length > 13 ? `${tool.slice(0, 12)}.` : tool;
    const iconSvg = renderIcon(tool, {
      x: 46.5,
      y: 28,
      size: 44,
      color: idx % 3 === 0 ? palette.accentStrong : palette.text,
    });
    const accentDot = palette.squares[1 + (idx % 4)];

    return `<g transform="translate(${fmt(x)}, ${fmt(y)})">
  <g class="tile-inner ti-${idx}">
    <rect width="${tileSize}" height="${tileSize}" rx="12" fill="${palette.tileBg}" stroke="${palette.border}" stroke-width="1"/>
    <rect x="${tileSize - 18}" y="12" width="6" height="6" rx="1.5" fill="${accentDot}"/>
    ${iconSvg}
    <text x="${tileSize / 2}" y="106" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="12.5" font-weight="400" fill="${palette.text}">${escapeXml(label)}</text>
  </g>
</g>`;
  }).join('\n');

  const safeTileCss = tools.map((_, idx) => {
    const startPct = 3 + idx * 1.65;
    const midPct = startPct + 2.6;
    const endPct = startPct + 4.4;
    return `@keyframes flipTile${idx} {
  0%, ${fmt(startPct, 1)}% { opacity: 0; transform: scaleX(0.06); }
  ${fmt(midPct, 1)}% { opacity: 1; transform: scaleX(1.05); }
  ${fmt(endPct, 1)}%, 88% { opacity: 1; transform: scaleX(1); }
  94%, 100% { opacity: 0; transform: scaleX(0.06); }
}
.ti-${idx} { animation: flipTile${idx} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`;
  }).join('\n');

  // Remove unused vars warnings via clean body
  void tilesSvg;
  void tileCss;

  const body = `
${buildCardShell({ width: WIDTH, height, palette })}
<g>
  <rect x="36" y="28" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <rect x="52" y="28" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
  <rect x="68" y="28" width="12" height="12" rx="3" fill="${palette.squares[2]}"/>
  <text x="94" y="39" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="700" fill="${palette.text}" letter-spacing="0.8">STACK</text>
  <text x="1244" y="39" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="700" fill="${palette.muted}" letter-spacing="0.6">${tools.length} TOOLS</text>
  <line x1="36" y1="60" x2="1244" y2="60" stroke="${palette.border}" stroke-width="1"/>
</g>
${safeTilesSvg}
`;

  const css = `
.tile-inner {
  transform-box: fill-box;
  transform-origin: center;
}
${safeTileCss}
@media (prefers-reduced-motion: reduce) {
  .tile-inner { opacity: 1 !important; transform: none !important; }
}
`;

  return {
    width: WIDTH,
    height,
    svg: buildSvgDocument({
      width: WIDTH,
      height,
      title: `Tech Stack (${tools.length} tools)`,
      fontCss,
      css,
      body,
    }),
  };
}
