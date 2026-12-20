import { mkdir, writeFile } from 'node:fs/promises';
import { publicStats } from '../server/public.mjs';
import { cardSvg, STYLES, SIZES, THEMES } from '../shared/card.mjs';
import { fmt } from '../shared/stats.mjs';

const login = 'BrenoFariasdaSilva', year = 2026;
const now = new Date(), date = now.toISOString().slice(0, 10);
const s = await publicStats(login, year, now);
const dir = `examples/${year}/${login}`;
const site = 'https://github-wrapped-e83.pages.dev';
const project = `https://github.com/${login}/GitHub-Wrapped`;
const profile = `${site}/profiles/${login}?year=${year}`;
const story = `${site}/story/${year}/${login}`;
const raw = `https://raw.githubusercontent.com/${login}/GitHub-Wrapped/main/${dir}`;
await mkdir(dir, { recursive: true });
const save = (file, data) => writeFile(dir + '/' + file, data);
const pages = [];
async function page(file, title, body) {
    pages.push(`- [${title}](${file}.md)`);
    await save(file + '.md', `# ${title}

[2026 index](README.md) · @${login} · Public snapshot as of ${date} UTC · Calendar through ${s.asOf}

${body}
`);
}
function table(rows) {
    return ['| Period | Contributions |', '| --- | ---: |', ...rows.map(r => `| ${r.name} | ${fmt(r.count)} |`)].join('\n');
}
const embed = (alt, url) => '\n\n```markdown\n![' + alt + '](' + url + ')\n```';
await page('overview', 'Year in code', `[${fmt(s.total)} contributions](heatmap.md) over **${s.activeDays} active days** averaged ${s.average.toFixed(1)} contributions per calendar day. The longest streak lasted ${s.longestStreak} days.

[Open the interactive dashboard](${profile}) · [View the GitHub calendar](https://github.com/users/${login}/contributions?from=2026-01-01&to=${s.asOf})

The public calendar combines qualifying activity and can include anonymized counts. A commit-only total is unavailable. [Stars](repositories.md) and [languages](languages.md) describe repositories on the collection date.`);

const cells = s.days.map((d, i) => {
    const x = 8 + 14 * Math.floor((i + s.days[0].weekday) / 7);
    const fill = ['#272e37', '#12583c', '#198c50', '#37b963', '#acfa8b'][[1, 10, 30, 60].filter(n => d.count >= n).length];
    return `<rect x="${x}" y="${8 + 14 * d.weekday}" width="12" height="12" rx="2" fill="${fill}"><title>${d.date} · ${d.count}</title></rect>`;
});
await save('calendar.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 112"><rect width="760" height="112" fill="#101519"/>${cells.join('\n')}</svg>\n`);
await page('heatmap', 'Contribution heatmap', `![Daily contributions](calendar.svg)

Read Sunday to Saturday down each column, weeks from left to right. Gray means zero. Greens start at 1, 10, 30 and 60 contributions. Blank space is outside the observed dates.

[Daily counts](days.csv) · ${fmt(s.total)} contributions${embed('2026 contribution calendar', raw + '/calendar.svg')}`);
await save('days.csv', 'date,contributions\n' + s.days.map(d => d.date + ',' + d.count).join('\n') + '\n');
await page('streaks', 'Streaks', `The longest run was **${s.longestStreak} days**, from ${s.streakStart} through ${s.streakEnd} inclusive. The run ending on ${s.asOf} was **${s.currentStreak} days**. A day needs at least one contribution. Runs stop at the calendar boundaries.`);
await page('activity', 'Monthly and weekday activity', `**${s.bestMonth.name}** led the months and **${s.bestDay.name}** led weekdays by total contributions. The last month includes only observed dates.

${table(s.months.slice(0, Number(s.asOf.slice(5, 7))))}

${table(s.weekdays)}`);
await page('repositories', 'Repositories and stars', `[${s.repositories} public repositories](https://github.com/${login}?tab=repositories) owned by the account, including forks, held **${fmt(s.stars)} stars** in total. This is a current balance across all creation years. Annual gains cannot be inferred.`);
await page('languages', 'Primary languages', `Each public repository with a primary language gets one vote. Unclassified repositories are excluded. The top five shares use all classified repositories as the denominator and are rounded.

| Language | Repositories | Share |
| --- | ---: | ---: |
${s.languages.map(l => `| ${l.name} | ${l.repositories} | ${l.percent}% |`).join('\n')}`);
await page('story', 'Story', `[Play the interactive story](${story})

${s.bestMonth.name} was the busiest month with **${fmt(s.bestMonth.count)}** contributions. Across the year, ${s.bestDay.name}s accounted for **${fmt(s.bestDay.count)}**. The longest daily run began on ${s.streakStart} and lasted ${s.longestStreak} days.

The story also shows a playful power title. This title is based on the contribution count.`);
const images = [];
for (const [i, style] of STYLES.entries()) {
    const size = SIZES[i], theme = THEMES[i];
    await save(style + '.svg', cardSvg(s, style, theme.id, size.id) + '\n');
    images.push(`### ${style} · ${theme.name} · ${size.width} × ${size.height}

![${style} card](${style}.svg)${embed(style + ' card', raw + '/' + style + '.svg')}`);
}
await page('cards', 'SVG cards', `[Open the card studio](${profile}) to choose a layout, palette and size. This live embed refreshes independently of the dated files. GitHub may cache it.${embed('Live Wrapped', site + '/api/card?username=' + login + '&year=2026&style=bento&theme=festival&size=embed')}

[Browse all four rendered layouts](images.md)`);
const badge = `https://img.shields.io/badge/2026_contributions-${s.total}-217a49`;
await page('badges', 'Badges', `## Account snapshot

![Contributions](${badge})${embed('2026 contributions as of ' + date, badge)}

## Live project status

[![Validation](${project}/actions/workflows/ci.yml/badge.svg?branch=main)](${project}/actions/workflows/ci.yml)

The validation badge tracks GitHub-Wrapped on main. It measures project CI only.${embed('Validation', project + '/actions/workflows/ci.yml/badge.svg?branch=main')}`);
await page('images', 'Shareable images', `Save these SVGs or export PNGs from the [profile](${profile}). The links follow the latest refresh on main. Use a commit permalink to freeze a snapshot.

${images.join('\n\n')}`);
await save('README.md', `# ${login} · 2026

Public GitHub data as of **${date} UTC**. Calendar through ${s.asOf}. Interactive pages and project badges change over time.

![2026 overview](og.svg)

${pages.join('\n')}

## Refresh

From the repository root run \`node scripts/showcase.mjs\` with Node 22 or 24. This reads the public GitHub calendar and paginated repository list anonymously. Compare the sum in [days.csv](days.csv) with the [calendar](https://github.com/users/${login}/contributions?from=2026-01-01&to=${s.asOf}) and review the repository totals and generated diff before publishing. No demo fallback is used.
`);
