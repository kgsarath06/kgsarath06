import { buildEmbeddedFontCss } from '../font.mjs';
import { renderIcon } from '../icons.mjs';
import {
  asciiSafe,
  buildCardShell,
  buildSvgDocument,
  escapeXml,
  fmt,
} from '../svg-utils.mjs';

const WIDTH = 305;
const HEIGHT = 84;

export async function renderLinkCard({ link, index, palette }) {
  const label = asciiSafe(link.label || 'Link');
  const handle = asciiSafe(link.handle || '');
  const trimmedHandle = handle.length > 20 ? `${handle.slice(0, 19)}.` : handle;
  const iconKey = link.icon || link.label || 'link';

  const fontCss = await buildEmbeddedFontCss({
    regularText: trimmedHandle,
    boldText: label,
  });

  const iconSvg = renderIcon(iconKey, {
    x: 31,
    y: 30,
    size: 24,
    color: palette.accentStrong,
  });

  const squares = [0, 1, 2].map((i) => {
    const fill = palette.squares[2 + i];
    return `<rect class="lk-sq lks-${i}" x="${WIDTH - 48 + i * 11}" y="38" width="8" height="8" rx="2" fill="${fill}"/>`;
  }).join('\n');

  const body = `
${buildCardShell({ width: WIDTH, height: HEIGHT, palette, radius: 14 })}
<g class="lk-body">
  <rect x="19" y="18" width="48" height="48" rx="11" fill="${palette.tileBg}" stroke="${palette.border}" stroke-width="1"/>
  ${iconSvg}
  <text x="80" y="38" font-family="'JetBrains Mono', monospace" font-size="15" font-weight="700" fill="${palette.text}">${escapeXml(label)}</text>
  <text x="80" y="57" font-family="'JetBrains Mono', monospace" font-size="11.5" font-weight="400" fill="${palette.muted}">${escapeXml(trimmedHandle)}</text>
  ${squares}
</g>
`;

  const offset = index * 3;
  const sqCss = [0, 1, 2].map((i) => {
    const s = 4 + offset + i * 2.5;
    return `@keyframes lkSq${i} {
  0%, ${fmt(s, 1)}% { opacity: 0.25; transform: scale(0.5); }
  ${fmt(s + 3.5, 1)}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0.25; transform: scale(0.5); }
}
.lks-${i} { animation: lkSq${i} 11s ease-in-out infinite; }`;
  }).join('\n');

  const css = `
.lk-sq {
  transform-box: fill-box;
  transform-origin: center;
}
.lk-body {
  animation: lkFade 11s ease-out infinite;
}
@keyframes lkFade {
  0%, ${fmt(2 + offset * 0.8, 1)}% { opacity: 0; transform: translateY(4px); }
  ${fmt(9 + offset * 0.8, 1)}%, 88% { opacity: 1; transform: translateY(0px); }
  94%, 100% { opacity: 0; transform: translateY(3px); }
}
${sqCss}
@media (prefers-reduced-motion: reduce) {
  .lk-sq, .lk-body { opacity: 1 !important; transform: none !important; }
}
`;

  return {
    width: WIDTH,
    height: HEIGHT,
    svg: buildSvgDocument({
      width: WIDTH,
      height: HEIGHT,
      title: `${label}: ${handle}`,
      fontCss,
      css,
      body,
    }),
  };
}
