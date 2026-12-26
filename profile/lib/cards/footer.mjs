import { buildEmbeddedFontCss } from '../font.mjs';
import {
  buildCardShell,
  buildSvgDocument,
  escapeXml,
  fmt,
} from '../svg-utils.mjs';

const WIDTH = 1280;
const HEIGHT = 124;

export async function renderFooterCard({ palette }) {
  const cmd = '$ git push origin main';
  const done = 'Everything up-to-date';
  const pct = '100%';

  const fontCss = await buildEmbeddedFontCss({
    regularText: done,
    boldText: `${cmd} ${pct}`,
  });

  const count = 50;
  const sqW = 19;
  const sqH = 14;
  const gap = 5.1;
  const startX = 36;
  const barY = 58;

  const baseRects = [];
  const activeRects = [];
  const barCss = [];

  for (let i = 0; i < count; i += 1) {
    const x = startX + i * (sqW + gap);
    baseRects.push(`<rect x="${fmt(x)}" y="${barY}" width="${sqW}" height="${sqH}" rx="3" fill="${palette.empty}"/>`);
    const shade = i === count - 1 ? 4 : i > count * 0.7 ? 3 : i > count * 0.35 ? 2 : 1;
    const grp = Math.min(24, Math.floor(i / 2));
    activeRects.push(`<rect class="fb-sq fb-${grp}" x="${fmt(x)}" y="${barY}" width="${sqW}" height="${sqH}" rx="3" fill="${palette.squares[shade]}"/>`);
  }

  for (let g = 0; g < 25; g += 1) {
    const sPct = 6 + g * 1.15;
    barCss.push(`@keyframes fbIn${g} {
  0%, ${fmt(sPct, 1)}% { opacity: 0; transform: scale(0.45); }
  ${fmt(sPct + 2, 1)}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0; transform: scale(0.45); }
}
.fb-${g} { animation: fbIn${g} 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`);
  }

  const body = `
${buildCardShell({ width: WIDTH, height: HEIGHT, palette })}
<text x="36" y="40" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="700" fill="${palette.text}">${escapeXml(cmd)}</text>
<text class="pct-label" x="${WIDTH - 36}" y="40" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="13" font-weight="700" fill="${palette.accentStrong}">${pct}</text>
<g id="bar-bg">
  ${baseRects.join('\n  ')}
</g>
<g id="bar-active">
  ${activeRects.join('\n  ')}
</g>
<g class="done-row">
  <rect x="36" y="88" width="10" height="10" rx="2.5" fill="${palette.accent}"/>
  <text x="54" y="98" font-family="'JetBrains Mono', monospace" font-size="13.5" font-weight="400" fill="${palette.muted}">${escapeXml(done)}</text>
</g>
`;

  const css = `
.fb-sq {
  transform-box: fill-box;
  transform-origin: center;
}
.done-row, .pct-label {
  animation: doneShow 12s ease-out infinite;
}
@keyframes doneShow {
  0%, 35% { opacity: 0; transform: translateY(4px); }
  41%, 88% { opacity: 1; transform: translateY(0px); }
  94%, 100% { opacity: 0; transform: translateY(3px); }
}
${barCss.join('\n')}
@media (prefers-reduced-motion: reduce) {
  .fb-sq, .done-row, .pct-label { opacity: 1 !important; transform: none !important; }
}
`;

  return {
    width: WIDTH,
    height: HEIGHT,
    svg: buildSvgDocument({
      width: WIDTH,
      height: HEIGHT,
      title: 'Git push origin main - Everything up-to-date',
      fontCss,
      css,
      body,
    }),
  };
}
