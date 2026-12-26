import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeStreaks } from './lib/sample-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const outDir = path.join(__dirname, 'data');
const outPath = path.join(outDir, 'github.json');

const GRAPHQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    followers {
      totalCount
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
            weekday
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

function mapLevel(levelEnum, count) {
  switch (levelEnum) {
    case 'NONE': return 0;
    case 'FIRST_QUARTILE': return 1;
    case 'SECOND_QUARTILE': return 2;
    case 'THIRD_QUARTILE': return 3;
    case 'FOURTH_QUARTILE': return 4;
    default:
      if (count <= 0) return 0;
      if (count <= 2) return 1;
      if (count <= 5) return 2;
      if (count <= 9) return 3;
      return 4;
  }
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('GITHUB_TOKEN not set; skipping GitHub API fetch. Render will use existing data or sample data.');
    process.exit(0);
  }

  const config = JSON.parse(await readFile(configPath, 'utf8'));
  const username = config.username?.trim();
  if (!username) {
    console.error('Missing "username" in profile/config.json');
    process.exit(1);
  }

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'github-profile-readme-cards',
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login: username },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL request failed (${res.status}): ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${json.errors.map((e) => e.message).join('; ')}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const cc = user.contributionsCollection;
  const repoNodes = user.repositories?.nodes || [];
  let stars = 0;
  const languageTotals = new Map();

  for (const repo of repoNodes) {
    if (!repo) continue;
    stars += Number(repo.stargazerCount) || 0;
    for (const edge of repo.languages?.edges || []) {
      const name = edge?.node?.name;
      const size = Number(edge?.size) || 0;
      if (!name || size <= 0) continue;
      languageTotals.set(name, (languageTotals.get(name) || 0) + size);
    }
  }

  const totalLangSize = [...languageTotals.values()].reduce((acc, v) => acc + v, 0);
  const sortedLangs = [...languageTotals.entries()]
    .sort((a, b) => b[1] - a[1]);

  const topLangs = sortedLangs.slice(0, 5);
  const otherSize = sortedLangs.slice(5).reduce((acc, [, v]) => acc + v, 0);
  if (otherSize > 0) {
    topLangs.push(['Other', otherSize]);
  }

  const languages = topLangs.map(([name, size]) => ({
    name,
    size,
    percent: totalLangSize > 0 ? Number(((size / totalLangSize) * 100).toFixed(2)) : 0,
  }));

  const weeks = (cc.contributionCalendar?.weeks || []).map((week) => ({
    contributionDays: (week.contributionDays || []).map((day) => ({
      date: day.date,
      contributionCount: Number(day.contributionCount) || 0,
      level: mapLevel(day.contributionLevel, Number(day.contributionCount) || 0),
      weekday: Number(day.weekday) || 0,
    })),
  }));

  const days = weeks.flatMap((w) => w.contributionDays);
  const streak = computeStreaks(days);

  const commits = (Number(cc.totalCommitContributions) || 0) + (Number(cc.restrictedContributionsCount) || 0);
  const prs = Number(user.pullRequests?.totalCount) || Number(cc.totalPullRequestContributions) || 0;
  const issues = Number(user.issues?.totalCount) || Number(cc.totalIssueContributions) || 0;
  const repos = Number(user.repositories?.totalCount) || repoNodes.length;
  const followers = Number(user.followers?.totalCount) || 0;

  const payload = {
    isSample: false,
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: { commits, prs, issues, stars, repos, followers },
    languages,
    calendar: {
      totalContributions: Number(cc.contributionCalendar?.totalContributions) || streak.totalContributions,
      weeks,
      days,
    },
    streak,
  };

  await mkdir(outDir, { recursive: true });
  await writeFile(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Saved GitHub data for ${user.login} to ${path.relative(rootDir, outPath)}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
