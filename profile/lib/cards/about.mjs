import { buildEmbeddedFontCss } from '../font.mjs';
import {
  asciiSafe,
  buildCardShell,
  buildSvgDocument,
  escapeXml,
  fmt,
  shortHash,
} from '../svg-utils.mjs';

const WIDTH = 1280;

export async function renderAboutCard({ config, palette }) {
  const items = (Array.isArray(config.about) ? config.about : []).slice(0, 6).map((item) => ({
    message: asciiSafe(item.message || ''),
    date: asciiSafe(item.date || ''),
    hash: shortHash(`${item.message || ''}|${item.date || ''}`),
  }));

  const rowH = 54;
  const topY = 82;
  const height = Math.max(240, topY + items.length * rowH + 26);

  const heading = '$ git log --graph --oneline';
  const branchLabel = '(HEAD -> main)';
  const regularText = items.map((i) => `${i.message} ${i.date}`).join(' ');
  const boldText = `${heading} ${branchLabel} ${items.map((i) => i.hash).join(' ')} ABOUT`;

  const fontCss = await buildEmbeddedFontCss({ regularText, boldText });

  const lineX = 56;
  const firstNodeY = topY + 22;
  const lastNodeY = topY + Math.max(0, items.length - 1) * rowH + 22;
  const branchLen = Math.max(1, lastNodeY - firstNodeY);

  const rowsSvg = items.map((item, idx) => {
    const cy = topY + idx * rowH + 22;
    const isHead = idx === 0;
    const nodeColor = isHead ? palette.accent : palette.squares[3];
    const hashColor = isHead ? palette.accentStrong : palette.muted;
    const msgX = isHead ? 310 : 186;
    const maxMsgChars = isHead ? 70 : 80;
    const message = item.message.length > maxMsgChars
      ? `${item.message.slice(0, maxMsgChars - 3).trimEnd()}...`
      : item.message;

    return `<g class="log-row row-${idx}">
  ${idx < items.length ? `<rect x="82" y="${cy - 20}" width="1162" height="40" rx="8" fill="${isHead ? palette.tileBg : 'transparent'}" stroke="${isHead ? palette.border : 'transparent'}" stroke-width="1"/>` : ''}
  <rect class="commit-node" x="${lineX - 7}" y="${cy - 7}" width="14" height="14" rx="3" fill="${nodeColor}" stroke="${palette.bg}" stroke-width="2"/>
  <text x="98" y="${cy + 5}" font-family="'JetBrains Mono', monospace" font-size="13.5" font-weight="700" fill="${hashColor}">${escapeXml(item.hash)}</text>
  ${isHead ? `<rect x="174" y="${cy - 11}" width="122" height="22" rx="5" fill="${palette.pillBg}" stroke="${palette.accent}" stroke-width="1"/>
  <text x="235" y="${cy + 4}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="11.5" font-weight="700" fill="${palette.accentStrong}">${escapeXml(branchLabel)}</text>` : ''}
  <text x="${msgX}" y="${cy + 5}" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="400" fill="${palette.text}">${escapeXml(message)}</text>
  <text x="1226" y="${cy + 5}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="12.5" font-weight="400" fill="${palette.muted}">${escapeXml(item.date)}</text>
</g>`;
  }).join('\n');

  const rowCss = items.map((_, idx) => {
    const startPct = 5 + idx * 7;
    const endPct = startPct + 6;
    return `@keyframes rowIn${idx} {
  0%, ${fmt(startPct, 1)}% { opacity: 0; transform: translateX(-10px); }
  ${fmt(endPct, 1)}%, 88% { opacity: 1; transform: translateX(0px); }
  95%, 100% { opacity: 0; transform: translateX(-6px); }
}
.row-${idx} { animation: rowIn${idx} 11.5s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`;
  }).join('\n');

  const body = `
${buildCardShell({ width: WIDTH, height, palette })}
<g>
  <rect x="36" y="28" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <rect x="52" y="28" width="12" height="12" rx="3" fill="${palette.squares[2]}"/>
  <rect x="68" y="28" width="12" height="12" rx="3" fill="${palette.squares[1]}"/>
  <text x="94" y="39" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="700" fill="${palette.text}">${escapeXml(heading)}</text>
  <text x="1244" y="39" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="700" fill="${palette.muted}" letter-spacing="1.2">ABOUT</text>
  <line x1="36" y1="60" x2="1244" y2="60" stroke="${palette.border}" stroke-width="1"/>
</g>
<line class="branch-bg" x1="${lineX}" y1="${firstNodeY}" x2="${lineX}" y2="${lastNodeY}" stroke="${palette.empty}" stroke-width="3" stroke-linecap="round"/>
<line class="branch-line" x1="${lineX}" y1="${firstNodeY}" x2="${lineX}" y2="${lastNodeY}" stroke="${palette.accent}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${fmt(branchLen)}" stroke-dashoffset="0"/>
${rowsSvg}
`;

  const css = `
.branch-line {
  animation: drawBranch 11.5s ease-in-out infinite;
}
@keyframes drawBranch {
  0%, 4% { stroke-dashoffset: ${fmt(branchLen)}; opacity: 0.25; }
  30%, 88% { stroke-dashoffset: 0; opacity: 1; }
  95%, 100% { stroke-dashoffset: ${fmt(branchLen)}; opacity: 0; }
}
.log-row {
  transform-box: fill-box;
  transform-origin: left center;
}
${rowCss}
@media (prefers-reduced-motion: reduce) {
  .branch-line { stroke-dashoffset: 0 !important; opacity: 1 !important; }
  .log-row { opacity: 1 !important; transform: none !important; }
}
`;

  return {
    width: WIDTH,
    height,
    svg: buildSvgDocument({
      width: WIDTH,
      height,
      title: `About ${config.name || config.username} - Git Log`,
      fontCss,
      css,
      body,
    }),
  };
}
