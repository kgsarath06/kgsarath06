import { buildEmbeddedFontCss } from '../font.mjs';
import {
  buildCardShell,
  buildSvgDocument,
  escapeXml,
  fmt,
  formatNumber,
  sampleBadge,
} from '../svg-utils.mjs';

const WIDTH = 630;
const HEIGHT = 360;

export async function renderStatsCard({ data, palette }) {
  const stats = data.stats || { commits: 0, prs: 0, issues: 0, stars: 0, repos: 0 };
  const isSample = Boolean(data.isSample);

  const metrics = [
    { key: 'Commits', value: Number(stats.commits) || 0 },
    { key: 'PRs', value: Number(stats.prs) || 0 },
    { key: 'Issues', value: Number(stats.issues) || 0 },
    { key: 'Stars', value: Number(stats.stars) || 0 },
    { key: 'Repos', value: Number(stats.repos) || 0 },
  ];

  const boldChars = `STATS GITHUB ${metrics.map((m) => formatNumber(m.value)).join(' ')} ${isSample ? 'SAMPLE DATA' : ''}`;
  const regularChars = `${metrics.map((m) => m.key).join(' ')} log scale`;

  const fontCss = await buildEmbeddedFontCss({
    regularText: regularChars,
    boldText: boldChars,
  });

  const maxBlocks = 10;
  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const logDenom = Math.log10(maxVal + 1);

  const blockW = 72;
  const blockH = 14;
  const blockGap = 4;
  const colPitch = 110;
  const startX = 62;
  const baseY = 296;

  const towersSvg = [];
  const towerCss = [];

  metrics.forEach((metric, colIdx) => {
    const x = startX + colIdx * colPitch;
    const filled = metric.value <= 0
      ? 0
      : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(metric.value + 1) / logDenom) * maxBlocks)));

    // Ghost background slots
    for (let b = 0; b < maxBlocks; b += 1) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      towersSvg.push(`<rect x="${fmt(x)}" y="${fmt(y)}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.empty}" opacity="0.55"/>`);
    }

    // Active stacked blocks
    for (let b = 0; b < filled; b += 1) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = b >= filled - 2 ? 4 : b >= Math.floor(filled * 0.5) ? 3 : b >= 1 ? 2 : 1;
      const fill = palette.squares[shadeIdx];
      const delayKey = `${colIdx}-${b}`;
      const startPct = 4 + colIdx * 3.8 + b * 1.4;
      const landPct = startPct + 4.5;

      towersSvg.push(`<rect class="blk b-${delayKey}" x="${fmt(x)}" y="${fmt(y)}" width="${blockW}" height="${blockH}" rx="3.5" fill="${fill}"/>`);
      towerCss.push(`@keyframes drop${colIdx}_${b} {
  0%, ${fmt(startPct, 1)}% { opacity: 0; transform: translateY(-28px); }
  ${fmt(landPct, 1)}%, 88% { opacity: 1; transform: translateY(0px); }
  94%, 100% { opacity: 0; transform: translateY(6px); }
}
.b-${delayKey} { animation: drop${colIdx}_${b} 11.5s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`);
    }

    const numY = baseY - filled * (blockH + blockGap) - 12;
    const numStart = 8 + colIdx * 3.8 + filled * 1.4;
    towersSvg.push(`<text class="num n-${colIdx}" x="${fmt(x + blockW / 2)}" y="${fmt(numY)}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="16" font-weight="700" fill="${palette.text}">${escapeXml(formatNumber(metric.value))}</text>`);
    towersSvg.push(`<text x="${fmt(x + blockW / 2)}" y="${baseY + 24}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="12.5" font-weight="400" fill="${palette.muted}">${escapeXml(metric.key)}</text>`);

    towerCss.push(`@keyframes numPop${colIdx} {
  0%, ${fmt(numStart, 1)}% { opacity: 0; transform: translateY(-8px); }
  ${fmt(numStart + 5, 1)}%, 88% { opacity: 1; transform: translateY(0px); }
  94%, 100% { opacity: 0; transform: translateY(-4px); }
}
.n-${colIdx} { animation: numPop${colIdx} 11.5s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`);
  });

  const body = `
${buildCardShell({ width: WIDTH, height: HEIGHT, palette })}
<g>
  <rect x="28" y="26" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <rect x="44" y="26" width="12" height="12" rx="3" fill="${palette.squares[2]}"/>
  <text x="68" y="37" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="700" fill="${palette.text}" letter-spacing="0.8">STATS</text>
  ${isSample ? sampleBadge(WIDTH - 124, 21, palette) : `<text x="${WIDTH - 28}" y="37" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="400" fill="${palette.muted}">log scale</text>`}
  <line x1="28" y1="56" x2="${WIDTH - 28}" y2="56" stroke="${palette.border}" stroke-width="1"/>
</g>
${towersSvg.join('\n')}
<line x1="42" y1="${baseY}" x2="${WIDTH - 42}" y2="${baseY}" stroke="${palette.border}" stroke-width="1.5"/>
<text x="${WIDTH - 28}" y="${HEIGHT - 16}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="400" fill="${palette.muted}">log scale</text>
`;

  const css = `
.blk, .num {
  transform-box: fill-box;
  transform-origin: center;
}
${towerCss.join('\n')}
@media (prefers-reduced-motion: reduce) {
  .blk, .num { opacity: 1 !important; transform: none !important; }
}
`;

  return {
    width: WIDTH,
    height: HEIGHT,
    svg: buildSvgDocument({
      width: WIDTH,
      height: HEIGHT,
      title: `GitHub Stats${isSample ? ' (Sample Data)' : ''}`,
      fontCss,
      css,
      body,
    }),
  };
}
