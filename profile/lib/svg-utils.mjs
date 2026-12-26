import { createHash } from 'node:crypto';

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function wrapText(text, maxChars = 48, maxLines = 2) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = word;
    } else {
      lines.push(word.slice(0, Math.max(1, maxChars - 3)) + '...');
      current = '';
    }

    if (lines.length === maxLines - 1) {
      const restIndex = words.indexOf(word);
      const remaining = [current, ...words.slice(restIndex + 1)].filter(Boolean).join(' ');
      if (remaining.length > maxChars) {
        lines.push(remaining.slice(0, Math.max(1, maxChars - 3)).trimEnd() + '...');
      } else if (remaining) {
        lines.push(remaining);
      }
      return lines.slice(0, maxLines);
    }
  }

  if (current) {
    lines.push(current);
  }

  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    const last = trimmed[maxLines - 1];
    trimmed[maxLines - 1] = last.length > maxChars - 3
      ? last.slice(0, Math.max(1, maxChars - 3)).trimEnd() + '...'
      : last + '...';
    return trimmed;
  }

  return lines;
}

export function shortHash(input) {
  return createHash('sha256').update(String(input ?? '')).digest('hex').slice(0, 7);
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fmt(num, digits = 2) {
  const n = Number(num);
  if (!Number.isFinite(n)) return '0';
  return Number(n.toFixed(digits)).toString();
}

export function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(Math.max(0, Math.round(Number(num) || 0)));
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(isoDate);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

export function formatDateRange(startIso, endIso) {
  if (!startIso && !endIso) return 'No active days';
  if (!startIso) return formatShortDate(endIso);
  if (!endIso || startIso === endIso) return formatShortDate(startIso);
  const s = new Date(`${startIso}T00:00:00Z`);
  const e = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return `${startIso} - ${endIso}`;
  if (s.getUTCFullYear() !== e.getUTCFullYear()) {
    return `${formatShortDate(startIso)} ${s.getUTCFullYear()} - ${formatShortDate(endIso)} ${e.getUTCFullYear()}`;
  }
  return `${formatShortDate(startIso)} - ${formatShortDate(endIso)}`;
}

export function reducedMotionCss() {
  return `@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
  }
}`;
}

export function sampleBadge(x, y, palette) {
  const label = 'SAMPLE DATA';
  const w = 96;
  const h = 22;
  return `<g class="sample-badge" transform="translate(${fmt(x)}, ${fmt(y)})">
    <rect width="${w}" height="${h}" rx="5" fill="${palette.pillBg}" stroke="${palette.border}" stroke-width="1"/>
    <rect x="8" y="8" width="6" height="6" rx="1.5" fill="${palette.accent}"/>
    <text x="19" y="14.5" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="700" fill="${palette.muted}" letter-spacing="0.4">${label}</text>
  </g>`;
}

export function buildCardShell({ width, height, palette, radius = 16 }) {
  return `<rect x="0.75" y="0.75" width="${fmt(width - 1.5)}" height="${fmt(height - 1.5)}" rx="${radius}" fill="${palette.bg}" stroke="${palette.border}" stroke-width="1.5"/>`;
}

export function buildSvgDocument({ width, height, title, fontCss = '', css = '', defs = '', body = '' }) {
  const safeTitle = escapeXml(title);
  const styleContent = `${fontCss}\n${css}\n${reducedMotionCss()}`.trim();
  const defsBlock = defs ? `<defs>\n${defs}\n</defs>\n` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${safeTitle}">
<title>${safeTitle}</title>
${defsBlock}<style><![CDATA[
${styleContent}
]]></style>
${body}
</svg>
`;
}

export function asciiSafe(str) {
  return String(str ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...');
}
