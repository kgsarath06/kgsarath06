import { buildEmbeddedFontCss } from '../font.mjs';
import {
  asciiSafe,
  buildCardShell,
  buildSvgDocument,
  escapeXml,
  fmt,
  wrapText,
} from '../svg-utils.mjs';

const HEADING_W = 1280;
const HEADING_H = 72;
const CARD_W = 630;
const CARD_H = 216;

export async function renderProjectsHeadingCard({ palette, count = 4 }) {
  const label = 'SELECTED PROJECTS';
  const countText = `${count} REPOS`;
  const fontCss = await buildEmbeddedFontCss({
    boldText: `${label} ${countText}`,
  });

  const squares = [];
  for (let i = 0; i < 5; i += 1) {
    squares.push(`<rect class="hd-sq hs-${i}" x="${36 + i * 16}" y="30" width="12" height="12" rx="3" fill="${palette.squares[4 - i]}"/>`);
  }

  const body = `
${buildCardShell({ width: HEADING_W, height: HEADING_H, palette })}
${squares.join('\n')}
<text x="128" y="42" font-family="'JetBrains Mono', monospace" font-size="15" font-weight="700" fill="${palette.text}" letter-spacing="1.2">${label}</text>
<text x="${HEADING_W - 36}" y="41" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="700" fill="${palette.muted}" letter-spacing="0.8">${countText}</text>
`;

  const css = `
.hd-sq {
  transform-box: fill-box;
  transform-origin: center;
}
${[0, 1, 2, 3, 4].map((i) => `@keyframes hdPop${i} {
  0%, ${4 + i * 3}% { opacity: 0.2; transform: scale(0.5); }
  ${9 + i * 3}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0.2; transform: scale(0.5); }
}
.hs-${i} { animation: hdPop${i} 11s ease-in-out infinite; }`).join('\n')}
@media (prefers-reduced-motion: reduce) {
  .hd-sq { opacity: 1 !important; transform: none !important; }
}
`;

  return {
    width: HEADING_W,
    height: HEADING_H,
    svg: buildSvgDocument({
      width: HEADING_W,
      height: HEADING_H,
      title: 'Selected Projects',
      fontCss,
      css,
      body,
    }),
  };
}

export async function renderProjectCard({ project, index, palette }) {
  const name = asciiSafe(project.name || `project-${index + 1}`);
  const descLines = wrapText(asciiSafe(project.description || ''), 54, 2);
  const language = asciiSafe(project.language || 'Code');
  const tags = (Array.isArray(project.tags) ? project.tags : []).slice(0, 3).map((t) => asciiSafe(t));
  const numLabel = String(index + 1).padStart(2, '0');

  const fontCss = await buildEmbeddedFontCss({
    regularText: `${descLines.join(' ')} ${language} ${tags.join(' ')}`,
    boldText: `${name} ${numLabel}`,
  });

  // Top-right 3x3 square motif
  const motif = [];
  const pattern = [
    [0, 1, 1],
    [1, 2, 3],
    [0, 3, 4],
  ];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const lvl = pattern[r][c];
      const idx = r * 3 + c;
      motif.push(`<rect class="pm-sq pm-${idx}" x="${CARD_W - 68 + c * 13}" y="${26 + r * 13}" width="10" height="10" rx="2.5" fill="${palette.squares[lvl]}"/>`);
    }
  }

  // Tag pills
  let tagX = 166;
  const tagPills = tags.map((tag) => {
    const pillW = Math.max(48, Math.round(tag.length * 7.6 + 20));
    if (tagX + pillW > CARD_W - 28) return '';
    const svg = `<g transform="translate(${tagX}, 158)">
  <rect width="${pillW}" height="26" rx="6" fill="${palette.pillBg}" stroke="${palette.border}" stroke-width="1"/>
  <text x="${pillW / 2}" y="17" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="400" fill="${palette.muted}">${escapeXml(tag)}</text>
</g>`;
    tagX += pillW + 8;
    return svg;
  }).join('\n');

  const descSvg = descLines
    .map((line, i) => `<text x="32" y="${102 + i * 24}" font-family="'JetBrains Mono', monospace" font-size="13.5" font-weight="400" fill="${palette.muted}">${escapeXml(line)}</text>`)
    .join('\n');

  // Subtle repo square glyph
  const repoIcon = `<g transform="translate(32, 34)">
  <rect x="0" y="0" width="18" height="22" rx="3" fill="none" stroke="${palette.accent}" stroke-width="1.8"/>
  <rect x="4" y="5" width="10" height="3" rx="1" fill="${palette.accent}"/>
  <rect x="4" y="11" width="6" height="3" rx="1" fill="${palette.squares[2]}"/>
</g>`;

  const body = `
${buildCardShell({ width: CARD_W, height: CARD_H, palette })}
<g class="proj-body">
  ${repoIcon}
  <text x="62" y="52" font-family="'JetBrains Mono', monospace" font-size="18.5" font-weight="700" fill="${palette.text}">${escapeXml(name)}</text>
  <text x="62" y="70" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="700" fill="${palette.muted}" letter-spacing="0.8">${numLabel}</text>
  ${descSvg}
  <line x1="32" y1="142" x2="${CARD_W - 32}" y2="142" stroke="${palette.border}" stroke-width="1"/>
  <rect x="32" y="165" width="11" height="11" rx="3" fill="${palette.accent}"/>
  <text x="51" y="175" font-family="'JetBrains Mono', monospace" font-size="12.5" font-weight="400" fill="${palette.text}">${escapeXml(language)}</text>
  ${tagPills}
</g>
<g id="motif">
  ${motif.join('\n  ')}
</g>
`;

  const offset = index * 3;
  const motifCss = [];
  for (let i = 0; i < 9; i += 1) {
    const sPct = (3 + offset + i * 1.4) % 45;
    motifCss.push(`@keyframes pmIn${i} {
  0%, ${fmt(sPct, 1)}% { opacity: 0.25; transform: scale(0.5); }
  ${fmt(sPct + 4, 1)}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0.25; transform: scale(0.5); }
}
.pm-${i} { animation: pmIn${i} 11.5s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`);
  }

  const css = `
.pm-sq {
  transform-box: fill-box;
  transform-origin: center;
}
.proj-body {
  animation: cardFade 11.5s ease-out infinite;
}
@keyframes cardFade {
  0%, ${fmt(2 + offset * 0.8, 1)}% { opacity: 0; transform: translateY(6px); }
  ${fmt(10 + offset * 0.8, 1)}%, 88% { opacity: 1; transform: translateY(0px); }
  94%, 100% { opacity: 0; transform: translateY(4px); }
}
${motifCss.join('\n')}
@media (prefers-reduced-motion: reduce) {
  .pm-sq, .proj-body { opacity: 1 !important; transform: none !important; }
}
`;

  return {
    width: CARD_W,
    height: CARD_H,
    svg: buildSvgDocument({
      width: CARD_W,
      height: CARD_H,
      title: `Project: ${name}`,
      fontCss,
      css,
      body,
    }),
  };
}
