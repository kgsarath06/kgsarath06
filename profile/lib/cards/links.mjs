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
    color: index % 2 === 0 ? palette.accentStrong : palette.accentPurple,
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

  const sqCss = [0, 1, 2].map((i) => {
    const delay = fmt(0.3 + index * 0.12 + i * 0.07, 2);
    return `.lks-${i} { animation: lkSq 0.38s ease-out ${delay}s 1 both; }`;
  }).join('\n');

  const css = `
.lk-sq {
  transform-box: fill-box;
  transform-origin: center;
}
.lk-body {
  animation: lkFade 0.5s ease-out ${fmt(0.12 + index * 0.12, 2)}s 1 both;
}
@keyframes lkFade {
  0% { opacity: 0; transform: translateY(4px); }
  100% { opacity: 1; transform: translateY(0px); }
}
@keyframes lkSq {
  0% { opacity: 0.25; transform: scale(0.5); }
  100% { opacity: 1; transform: scale(1); }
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
