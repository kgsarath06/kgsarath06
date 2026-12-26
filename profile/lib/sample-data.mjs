import { seededRandom } from './svg-utils.mjs';

export function computeStreaks(days) {
  if (!Array.isArray(days) || days.length === 0) {
    return {
      totalContributions: 0,
      currentStreak: 0,
      currentStart: null,
      currentEnd: null,
      longestStreak: 0,
      longestStart: null,
      longestEnd: null,
      longestDates: [],
    };
  }

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let totalContributions = 0;

  let longestStreak = 0;
  let longestStartIdx = -1;
  let longestEndIdx = -1;

  let runLength = 0;
  let runStartIdx = -1;

  for (let i = 0; i < sorted.length; i += 1) {
    const count = Number(sorted[i].contributionCount) || 0;
    totalContributions += count;
    if (count > 0) {
      if (runLength === 0) {
        runStartIdx = i;
      }
      runLength += 1;
      if (runLength >= longestStreak) {
        longestStreak = runLength;
        longestStartIdx = runStartIdx;
        longestEndIdx = i;
      }
    } else {
      runLength = 0;
      runStartIdx = -1;
    }
  }

  const longestDates = longestStartIdx >= 0 && longestEndIdx >= longestStartIdx
    ? sorted.slice(longestStartIdx, longestEndIdx + 1).map((d) => d.date)
    : [];

  // Current streak: allow today to have 0 commits if yesterday is active (standard GitHub streak convention)
  let currentEndIdx = sorted.length - 1;
  if ((Number(sorted[currentEndIdx]?.contributionCount) || 0) === 0 && currentEndIdx > 0) {
    if ((Number(sorted[currentEndIdx - 1]?.contributionCount) || 0) > 0) {
      currentEndIdx -= 1;
    }
  }

  let currentStreak = 0;
  let currentStartIdx = -1;
  if (currentEndIdx >= 0 && (Number(sorted[currentEndIdx].contributionCount) || 0) > 0) {
    let idx = currentEndIdx;
    while (idx >= 0 && (Number(sorted[idx].contributionCount) || 0) > 0) {
      currentStreak += 1;
      currentStartIdx = idx;
      idx -= 1;
    }
  }

  return {
    totalContributions,
    currentStreak,
    currentStart: currentStartIdx >= 0 ? sorted[currentStartIdx].date : null,
    currentEnd: currentStreak > 0 ? sorted[currentEndIdx].date : null,
    longestStreak,
    longestStart: longestStartIdx >= 0 ? sorted[longestStartIdx].date : null,
    longestEnd: longestEndIdx >= 0 ? sorted[longestEndIdx].date : null,
    longestDates,
  };
}

function toLevel(count) {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

export function getSampleData(referenceDate = new Date()) {
  const rng = seededRandom(20261226);
  const totalDays = 364; // 52 full weeks
  const end = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate()));

  const days = [];
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const d = new Date(end.getTime() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const weekday = d.getUTCDay();
    const daysFromEnd = i;

    let count = 0;
    // Plant a clean 27-day longest streak around mid-year
    if (daysFromEnd >= 120 && daysFromEnd <= 146) {
      count = 3 + Math.floor(rng() * 10);
    } else if (daysFromEnd < 9) {
      // Current 9-day streak
      count = 2 + Math.floor(rng() * 8);
    } else if (daysFromEnd === 9) {
      count = 0;
    } else {
      const baseChance = weekday === 0 || weekday === 6 ? 0.36 : 0.64;
      if (rng() < baseChance) {
        const burst = rng();
        if (burst > 0.9) count = 10 + Math.floor(rng() * 5);
        else if (burst > 0.68) count = 6 + Math.floor(rng() * 4);
        else if (burst > 0.35) count = 3 + Math.floor(rng() * 3);
        else count = 1 + Math.floor(rng() * 2);
      }
    }

    days.push({
      date: iso,
      contributionCount: count,
      level: toLevel(count),
      weekday,
    });
  }

  // Group into 52 Sunday-aligned-like columns of 7 for clean rendering
  const weeks = [];
  for (let w = 0; w < days.length; w += 7) {
    weeks.push({ contributionDays: days.slice(w, w + 7) });
  }

  const streak = computeStreaks(days);

  const languages = [
    { name: 'TypeScript', size: 382000, percent: 38 },
    { name: 'JavaScript', size: 241000, percent: 24 },
    { name: 'Python', size: 152000, percent: 15 },
    { name: 'CSS', size: 111000, percent: 11 },
    { name: 'HTML', size: 70000, percent: 7 },
    { name: 'Shell', size: 50000, percent: 5 },
  ];

  return {
    isSample: true,
    fetchedAt: null,
    stats: {
      commits: 842,
      prs: 46,
      issues: 29,
      stars: 164,
      repos: 22,
      followers: 88,
    },
    languages,
    calendar: {
      totalContributions: streak.totalContributions,
      weeks,
      days,
    },
    streak,
  };
}
