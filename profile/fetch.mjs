import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUTPUT_PATH = path.join(DATA_DIR, 'github.json');

const QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
      totalCount
      nodes {
        name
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
    pullRequests { totalCount }
    issues { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

function computeStreaks(days) {
  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (runCount === 0) runStart = day.date;
      runCount += 1;
      if (runCount > longest.count) {
        longest = { count: runCount, start: runStart, end: day.date };
      }
    } else {
      runCount = 0;
      runStart = null;
    }
  }

  // Current streak: start from today, or allow yesterday if today is still 0
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].contributionCount === 0) {
    idx -= 1;
  }
  let current = { count: 0, start: null, end: null };
  while (idx >= 0 && days[idx].contributionCount > 0) {
    current.count += 1;
    current.start = days[idx].date;
    if (!current.end) current.end = days[idx].date;
    idx -= 1;
  }

  return { current, longest };
}

function allocatePercentages(langTotals) {
  const entries = [...langTotals.entries()]
    .map(([name, info]) => ({ name, size: info.size, color: info.color || '#E1141A' }))
    .sort((a, b) => b.size - a.size);

  const totalSize = entries.reduce((sum, item) => sum + item.size, 0);
  if (totalSize === 0 || entries.length === 0) return [];

  // Show top 5 languages and group any remainder into "Other"
  const top = entries.slice(0, 5);
  const restSize = entries.slice(5).reduce((sum, item) => sum + item.size, 0);
  if (restSize > 0) {
    top.push({ name: 'Other', size: restSize, color: '#9E8581' });
  }

  // Largest-remainder method so percentages always sum to exactly 100
  const raw = top.map((item) => {
    const exact = (item.size / totalSize) * 100;
    return {
      ...item,
      exact,
      pct: Math.floor(exact),
      rem: exact - Math.floor(exact),
    };
  });

  // Ensure any non-zero language with tiny share still gets visibility if possible
  let remaining = 100 - raw.reduce((sum, item) => sum + item.pct, 0);
  const byRemainder = [...raw].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < remaining; i += 1) {
    byRemainder[i % byRemainder.length].pct += 1;
  }

  return raw
    .filter((item) => item.pct > 0)
    .sort((a, b) => b.pct - a.pct)
    .map(({ name, size, color, pct }) => ({ name, size, color, pct }));
}

async function main() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) {
    console.log('No GITHUB_TOKEN found — skipping fetch. Cards will render with sample data.');
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-cards`,
    },
    body: JSON.stringify({ query: QUERY, variables: { login: username } }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub GraphQL request failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const repoNodes = user.repositories?.nodes || [];
  const stars = repoNodes.reduce((sum, repo) => sum + (repo.stargazerCount || 0), 0);

  const langTotals = new Map();
  for (const repo of repoNodes) {
    for (const edge of repo.languages?.edges || []) {
      const name = edge.node.name;
      const prev = langTotals.get(name) || { size: 0, color: edge.node.color };
      langTotals.set(name, { size: prev.size + edge.size, color: prev.color || edge.node.color });
    }
  }

  const weeks = user.contributionsCollection?.contributionCalendar?.weeks || [];
  const flatDays = weeks.flatMap((w) => w.contributionDays || []);
  const streaks = computeStreaks(flatDays);

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  const payload = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits:
        (user.contributionsCollection?.totalCommitContributions || 0) +
        (user.contributionsCollection?.restrictedContributionsCount || 0),
      prs: user.pullRequests?.totalCount || 0,
      issues: user.issues?.totalCount || 0,
      stars,
      repos: user.repositories?.totalCount || 0,
      followers: user.followers?.totalCount || 0,
    },
    languages: allocatePercentages(langTotals),
    calendar: {
      totalContributions:
        user.contributionsCollection?.contributionCalendar?.totalContributions || 0,
      weeks: weeks.map((w) =>
        w.contributionDays.map((d) => ({
          date: d.date,
          count: d.contributionCount,
          level: levelMap[d.contributionLevel] ?? 0,
        }))
      ),
    },
    streaks,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(
    `Fetched GitHub data for ${user.login}: ${payload.calendar.totalContributions} contributions, ${payload.stats.repos} repos, ${payload.stats.commits} commits, ${payload.languages.length} languages.`
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
