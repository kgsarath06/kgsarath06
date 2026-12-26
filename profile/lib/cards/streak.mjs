import { buildEmbeddedFontCss } from '../font.mjs';
import {
  buildCardShell,
  buildSvgDocument,
  escapeXml,
  fmt,
  formatDateRange,
  formatNumber,
  sampleBadge,
} from '../svg-utils.mjs';

const WIDTH = 1280;
const HEIGHT = 280;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function renderStreakCard({ data, palette }) {
  const isSample = Boolean(data.isSample);
  const weeks = (data.calendar?.weeks || []).slice(-53);
  const streak = data.streak || {
    totalContributions: 0,
    currentStreak: 0,
    currentStart: null,
    currentEnd: null,
    longestStreak: 0,
    longestStart: null,
    longestEnd: null,
    longestDates: [],
  };

  const totalText = formatNumber(data.calendar?.totalContributions || streak.totalContributions);
  const currentText = `${formatNumber(streak.currentStreak)} ${streak.currentStreak === 1 ? 'day' : 'days'}`;
  const longestText = `${formatNumber(streak.longestStreak)} ${streak.longestStreak === 1 ? 'day' : 'days'}`;
  const currentRange = formatDateRange(streak.currentStart, streak.currentEnd);
  const longestRange = formatDateRange(streak.longestStart, streak.longestEnd);

  const boldChars = `CONTRIBUTION STREAK ${totalText} ${currentText} ${longestText} ${isSample ? 'SAMPLE DATA' : ''}`;
  const regularChars = `${MONTHS.join(' ')} Less More TOTAL CONTRIBUTIONS CURRENT STREAK LONGEST STREAK ${currentRange} ${longestRange} year`;

  const fontCss = await buildEmbeddedFontCss({
    regularText: regularChars,
    boldText: boldChars,
  });

  // Left: Full-year contribution graph
  const sq = 12.2;
  const pitch = 15.2;
  const graphX = 38;
  const graphY = 104;

  const longestMap = new Map();
  (streak.longestDates || []).forEach((date, idx) => {
    longestMap.set(date, idx);
  });
  const longestLen = Math.max(1, (streak.longestDates || []).length);

  const baseCells = [];
  const streakOverlays = [];
  const monthLabels = [];
  let prevMonth = -1;
  let lastLabelWeek = -3;

  weeks.forEach((week, wi) => {
    const days = week.contributionDays || [];
    const firstDate = days[0]?.date;
    if (firstDate) {
      const m = new Date(`${firstDate}T00:00:00Z`).getUTCMonth();
      if (m !== prevMonth && wi < weeks.length - 2 && wi - lastLabelWeek >= 2) {
        monthLabels.push(`<text x="${fmt(graphX + wi * pitch)}" y="${graphY - 10}" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="400" fill="${palette.muted}">${MONTHS[m]}</text>`);
        prevMonth = m;
        lastLabelWeek = wi;
      } else if (m !== prevMonth) {
        prevMonth = m;
      }
    }

    const colBucket = Math.min(12, Math.floor((wi / Math.max(1, weeks.length - 1)) * 12.99));

    days.forEach((day, di) => {
      const row = Number.isFinite(day.weekday) && weeks.length >= 52 && days.length < 7 ? day.weekday : di;
      const x = graphX + wi * pitch;
      const y = graphY + row * pitch;
      const level = Math.min(4, Math.max(0, Number(day.level) || 0));
      const fill = palette.squares[level];

      baseCells.push(`<rect class="cal-sq cc-${colBucket}" x="${fmt(x)}" y="${fmt(y)}" width="${sq}" height="${sq}" rx="2.6" fill="${fill}"/>`);

      if (longestMap.has(day.date)) {
        const idx = longestMap.get(day.date);
        const sBucket = Math.min(19, Math.floor((idx / longestLen) * 19.99));
        // Resting state shows crisp accent border highlighting the longest streak
        const highlightFill = palette.isDark ? '#FF5A5E' : '#E1141A';
        const ringColor = palette.isDark ? '#FBF3EC' : '#1E0B0C';
        streakOverlays.push(`<rect class="st-sq st-${sBucket}" x="${fmt(x - 0.5)}" y="${fmt(y - 0.5)}" width="${fmt(sq + 1)}" height="${fmt(sq + 1)}" rx="3" fill="${highlightFill}" stroke="${ringColor}" stroke-width="1"/>`);
      }
    });
  });

  // Base graph ripple (0..22%)
  const calCss = [];
  for (let c = 0; c <= 12; c += 1) {
    const sPct = 2 + c * 1.1;
    calCss.push(`@keyframes calIn${c} {
  0%, ${fmt(sPct, 1)}% { opacity: 0; transform: scale(0.4); }
  ${fmt(sPct + 4, 1)}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0; transform: scale(0.4); }
}
.cc-${c} { animation: calIn${c} 13s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`);
  }

  // Longest streak lights up day by day (20%..44%)
  const stCss = [];
  for (let s = 0; s < 20; s += 1) {
    const sPct = 20 + s * 1.15;
    stCss.push(`@keyframes stIn${s} {
  0%, ${fmt(sPct, 1)}% { opacity: 0; transform: scale(0.35); }
  ${fmt(sPct + 2.2, 1)}% { opacity: 1; transform: scale(1.22); }
  ${fmt(sPct + 4.4, 1)}%, 88% { opacity: 1; transform: scale(1); }
  94%, 100% { opacity: 0; transform: scale(0.35); }
}
.st-${s} { animation: stIn${s} 13s cubic-bezier(0.22, 1, 0.36, 1) infinite; }`);
  }

  // Legend below graph
  const legY = graphY + 7 * pitch + 20;
  const legendSwatches = palette.squares
    .map((c, i) => `<rect x="${graphX + 548 + i * 16}" y="${legY - 10}" width="11" height="11" rx="2.5" fill="${c}"/>`)
    .join('\n');

  // Right: 3 metric panels
  const divX = 876;
  const metricsX = 908;

  const body = `
${buildCardShell({ width: WIDTH, height: HEIGHT, palette })}
<g>
  <rect x="36" y="26" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <rect x="52" y="26" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
  <text x="78" y="37" font-family="'JetBrains Mono', monospace" font-size="14" font-weight="700" fill="${palette.text}" letter-spacing="0.8">CONTRIBUTION STREAK</text>
  ${isSample ? sampleBadge(WIDTH - 134, 21, palette) : `<text x="${WIDTH - 36}" y="37" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="11.5" font-weight="400" fill="${palette.muted}">last 12 months</text>`}
  <line x1="36" y1="56" x2="${WIDTH - 36}" y2="56" stroke="${palette.border}" stroke-width="1"/>
</g>
<g id="month-labels">
  ${monthLabels.join('\n  ')}
</g>
<g id="cal-grid">
  ${baseCells.join('\n  ')}
</g>
<g id="streak-overlay">
  ${streakOverlays.join('\n  ')}
</g>
<g>
  <text x="${graphX}" y="${legY}" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="400" fill="${palette.muted}">Longest streak highlighted</text>
  <text x="${graphX + 538}" y="${legY}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="400" fill="${palette.muted}">Less</text>
  ${legendSwatches}
  <text x="${graphX + 634}" y="${legY}" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="400" fill="${palette.muted}">More</text>
</g>
<line x1="${divX}" y1="74" x2="${divX}" y2="${HEIGHT - 24}" stroke="${palette.border}" stroke-width="1"/>
<g class="stat-col">
  <text x="${metricsX}" y="94" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="400" fill="${palette.muted}" letter-spacing="0.8">TOTAL CONTRIBUTIONS</text>
  <text x="${metricsX}" y="122" font-family="'JetBrains Mono', monospace" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(totalText)}</text>

  <line x1="${metricsX}" y1="138" x2="1244" y2="138" stroke="${palette.border}" stroke-width="1"/>
  <text x="${metricsX}" y="160" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="400" fill="${palette.muted}" letter-spacing="0.8">CURRENT STREAK</text>
  <text x="${metricsX}" y="186" font-family="'JetBrains Mono', monospace" font-size="20" font-weight="700" fill="${palette.text}">${escapeXml(currentText)}</text>
  <text x="${metricsX}" y="203" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="400" fill="${palette.muted}">${escapeXml(currentRange)}</text>

  <line x1="${metricsX}" y1="215" x2="1244" y2="215" stroke="${palette.border}" stroke-width="1"/>
  <rect x="${metricsX}" y="226" width="8" height="8" rx="2" fill="${palette.accent}"/>
  <text x="${metricsX + 16}" y="234" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="400" fill="${palette.muted}" letter-spacing="0.8">LONGEST STREAK</text>
  <text x="${metricsX}" y="258" font-family="'JetBrains Mono', monospace" font-size="20" font-weight="700" fill="${palette.accentStrong}">${escapeXml(longestText)}</text>
  <text x="${metricsX + 148}" y="256" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="400" fill="${palette.muted}">${escapeXml(longestRange)}</text>
</g>
`;

  const css = `
.cal-sq, .st-sq {
  transform-box: fill-box;
  transform-origin: center;
}
.stat-col {
  animation: statFade 13s ease-out infinite;
}
@keyframes statFade {
  0%, 16% { opacity: 0; transform: translateX(8px); }
  26%, 88% { opacity: 1; transform: translateX(0px); }
  94%, 100% { opacity: 0; transform: translateX(6px); }
}
${calCss.join('\n')}
${stCss.join('\n')}
@media (prefers-reduced-motion: reduce) {
  .cal-sq, .st-sq, .stat-col { opacity: 1 !important; transform: none !important; }
}
`;

  return {
    width: WIDTH,
    height: HEIGHT,
    svg: buildSvgDocument({
      width: WIDTH,
      height: HEIGHT,
      title: `Contribution Streak${isSample ? ' (Sample Data)' : ''}`,
      fontCss,
      css,
      body,
    }),
  };
}
