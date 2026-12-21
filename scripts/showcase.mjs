import assert from 'node:assert/strict';
import { renderShowcase } from './showcase-images.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { publicStats } from '../server/public.mjs';
import { cardSvg, STYLES, SIZES, THEMES } from '../shared/card.mjs';
import { fmt } from '../shared/stats.mjs';

const owner = 'BrenoFariasdaSilva';
const login = 'BrenoFariasDaSilva', other = 'ManoelCampos', year = 2026;
const now = new Date(), date = now.toISOString().slice(0, 10);
const captured = now.toISOString().slice(11, 19);
const accounts = await Promise.all([login, other].map(user => publicStats(user, year, now)));
const [s, peer] = accounts;
for (const [i, account] of accounts.entries()) {
    assert.equal(account.demo, false);
    assert.equal(account.profile.login, [login, other][i]);
    assert.equal(account.year, year);
    assert.equal(account.asOf, date < '2026-12-31' ? date : '2026-12-31');
    for (const language of account.languages) {
        // Only plain language labels may enter Markdown tables or cards.
        assert.ok(/^[\p{L}\p{N} .#&+_-]{1,64}$/u.test(language.name));
    }
    for (const series of [account.days, account.months, account.weekdays]) {
        assert.equal(series.reduce((sum, row) => sum + row.count, 0), account.total);
    }
}
const dir = `examples/${year}/${owner}`;
const site = 'https://github-wrapped-e83.pages.dev';
const project = `https://github.com/${owner}/GitHub-Wrapped`;
const profile = `${site}/profiles/${login}?year=${year}`;
const story = `${site}/story/${year}/${login}`;
const raw = `https://raw.githubusercontent.com/${owner}/GitHub-Wrapped/main/${dir}`;
const compare = `${site}/compare?a=${login}&b=${other}&year=${year}`;
const output = new Map();
const save = (file, data) => output.set(file, data);
const pages = [];
function page(file, title, body) {
    pages.push(`- [${title}](${file}.md)`);
    save(file + '.md', `# ${title}

[2026 index](README.md) · [@${login}](${profile}) · Public snapshot as of ${date} UTC at ${captured} · Calendar through ${s.asOf}

${body}
`);
}
function table(rows) {
    return ['| Period | Contributions |', '| --- | ---: |', ...rows.map(r => `| ${r.name} | ${fmt(r.count)} |`)].join('\n');
}
const embed = (alt, url) => '\n\n```markdown\n![' + alt + '](' + url + ')\n```';
page('overview', 'Year in code', `![Profile dashboard for ${login}](screenshots/dashboard.png)

[${fmt(s.total)} contributions](heatmap.md) over **${s.activeDays} active days** averaged ${s.average.toFixed(1)} contributions per calendar day. The longest streak lasted ${s.longestStreak} days.

[Open the interactive dashboard](${profile}) · [View the GitHub calendar](https://github.com/users/${login}/contributions?from=2026-01-01&to=${s.asOf})

The public calendar combines qualifying activity and can include anonymized counts. A commit-only total is unavailable. [Stars](repositories.md) and [languages](languages.md) describe repositories on the collection date.

![Daily activity, months and languages](screenshots/details.png)`);

page('compare', 'Compare two profiles', `[Open the live comparison](${compare}) · [Breno’s profile](${profile}) · [Manoel’s profile](${site}/profiles/${other}?year=${year})

![${login} and ${other} with side-by-side calendars and four metrics](screenshots/compare.png)

| Metric | ${login} | ${other} |
| --- | ---: | ---: |
| Calendar contributions | ${fmt(s.total)} | ${fmt(peer.total)} |
| Longest streak in days | ${s.longestStreak} | ${peer.longestStreak} |
| Active days | ${s.activeDays} | ${peer.activeDays} |
| Current repository stars | ${fmt(s.stars)} | ${fmt(peer.stars)} |
| Most common primary language | ${s.languages[0]?.name ?? 'Unavailable'} | ${peer.languages[0]?.name ?? 'Unavailable'} |

The score counts which profile has the higher value in each of the four numeric rows. Ties are shown separately. This comparison measures public activity, which can include anonymized counts. It cannot measure developer ability.

Both calendars start on January 1. Stars and languages reflect the repositories at collection time. [Download both daily series](comparison.csv).${embed('2026 profile comparison', raw + '/screenshots/compare.png')}`);
save('comparison.csv', `date,${login},${other}\n` + s.days.map((day, i) => {
    assert.equal(day.date, peer.days[i].date);
    return [day.date, day.count, peer.days[i].count].join(',');
}).join('\n') + '\n');

const cells = s.days.map((d, i) => {
    const x = 8 + 14 * Math.floor((i + s.days[0].weekday) / 7);
    const fill = ['#272e37', '#12583c', '#198c50', '#37b963', '#acfa8b'][[1, 10, 30, 60].filter(n => d.count >= n).length];
    return `<rect x="${x}" y="${8 + 14 * d.weekday}" width="12" height="12" rx="2" fill="${fill}"><title>${d.date} · ${d.count}</title></rect>`;
});
save('calendar.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 112"><rect width="760" height="112" fill="#101519"/>${cells.join('\n')}</svg>\n`);
page('heatmap', 'Contribution heatmap', `![Daily contributions](calendar.svg)

Read Sunday to Saturday down each column, weeks from left to right. Gray means zero. Greens start at 1, 10, 30 and 60 contributions. Blank space is outside the observed dates.

[Daily counts](days.csv) · ${fmt(s.total)} contributions${embed('2026 contribution calendar', raw + '/calendar.svg')}`);
save('days.csv', 'date,contributions\n' + s.days.map(d => d.date + ',' + d.count).join('\n') + '\n');
page('streaks', 'Streaks', `![Longest contribution streak](screenshots/streak.png)

The longest run was **${s.longestStreak} days**, from ${s.streakStart} through ${s.streakEnd} inclusive. The run ending on ${s.asOf} was **${s.currentStreak} days**. A day needs at least one contribution. Runs stop at the calendar boundaries.`);
page('activity', 'Monthly and weekday activity', `**${s.bestMonth.name}** led the months and **${s.bestDay.name}** led weekdays by total contributions. The last month includes only observed dates. The two tables group the same ${fmt(s.total)} contributions in different ways.

## Monthly totals

![Contributions by month](screenshots/best-month.png)

${table(s.months.slice(0, Number(s.asOf.slice(5, 7))))}

## Weekday totals

![Contributions by weekday](screenshots/best-day.png)

${table(s.weekdays)}`);
page('repositories', 'Repositories and stars', `[${s.repositories} public repositories](https://github.com/${login}?tab=repositories) owned by the account, including forks, held **${fmt(s.stars)} stars** in total. This is a current balance across all creation years. Annual gains cannot be inferred.

![Repository stars and ownership count](screenshots/stars.png)`);
page('languages', 'Primary languages', `![Language distribution](screenshots/languages.png)

Each public repository with a primary language gets one vote. Unclassified repositories are excluded. The top five shares use all classified repositories as the denominator and are rounded.

| Language | Repositories | Share |
| --- | ---: | ---: |
${s.languages.map(l => `| ${l.name} | ${l.repositories} | ${l.percent}% |`).join('\n')}`);
page('story', 'Story', `[Play the interactive story](${story})

${s.bestMonth.name} was the busiest month with **${fmt(s.bestMonth.count)}** contributions. Across the year, ${s.bestDay.name}s accounted for **${fmt(s.bestDay.count)}**. The longest daily run began on ${s.streakStart} and lasted ${s.longestStreak} days.

![Opening chapter](screenshots/intro.png)

| Chapter | View |
| --- | --- |
| Contributions | [Calendar and daily average](screenshots/contributions.png) |
| Streak | [Longest run](streaks.md) |
| Best month and day | [Activity charts](activity.md) |
| Stars | [Repository snapshot](repositories.md) |
| Languages | [Primary languages](languages.md) |
| Power | [${s.power}](power.md), a playful label derived from the contribution count |
| Finale | [Card studio](cards.md) |`);
page('installation', 'Installation activity', `The [hosted site](${site}/2026) disables the installation dashboard, activity writes and recent feed. It has no visitor statistics to display here.

A self-hosted Node installation can show its own activity by period, device, source and country, with a globe and an opt-in recent feed. These describe use of that installation. For ${login}’s GitHub activity, see the [contribution calendar](heatmap.md) and [monthly and weekday charts](activity.md).

[Installation instructions](../../../README.md) · [Hosted privacy policy](${site}/privacy)`);

page('power', 'Activity tier', `The story assigns **${s.power}** for ${fmt(s.total)} contributions. This label is a playful summary, not a verified percentile or a measure of skill.

![Activity tier from the 2026 story](screenshots/power.png)`);

const images = [], cards = [];
const palettes = { bento: 'festival', poster: 'green', headline: 'sunset', og: 'graphite' };
const descriptions = {
    bento: 'A vertical story card with the contribution total, streak and primary languages.',
    poster: 'A square summary for a social post. The largest figure counts contributions.',
    headline: 'A wide summary with the contribution count above six highlights.',
    og: 'A compact link preview with a calendar and active days. The artwork labels this layout Classic.'
};
for (const [i, style] of STYLES.entries()) {
    const size = SIZES[i], theme = THEMES.find(item => item.id === palettes[style]);
    const svg = cardSvg(s, style, theme.id, size.id) + '\n';
    cards.push({ style, size, svg });
    save(style + '.svg', svg);
    const title = style === 'og' ? 'OG' : style[0].toUpperCase() + style.slice(1);
    const label = `${title} · ${theme.name} · ${size.width} × ${size.height}`;
    const live = `${site}/api/card?username=${login}&year=${year}&style=${style}&theme=${theme.id}&size=${size.id}`;
    images.push(`### [${label}](${style}.md)

[SVG](${style}.svg) · [PNG](${style}.png) · [Live SVG](${live})

<img src="${style}.png" alt="${login} 2026 ${title} card" width="420">`);
    page(style, title + ' card', `${descriptions[style]} **${theme.name}** · ${size.width} × ${size.height} px.

[SVG](${style}.svg) · [PNG](${style}.png) · [All layouts](images.md) · [Live SVG](${live})

![${login} 2026 ${title} card](${style}.svg)

## Embed the saved image

The URL follows the snapshot on main. Replace main with a commit SHA to keep this version.${embed(login + ' 2026 ' + title, raw + '/' + style + '.svg')}

## Embed the live card

The live version can change as new data becomes available.${embed(login + ' 2026 ' + title, live)}`);
}
page('cards', 'Card studio', `![Four card layouts in the studio](screenshots/studio.png)

[Open the card studio](${profile}) and choose [Bento](bento.md), [Poster](poster.md), [Headline](headline.md) or [OG](og.md). Try any of the five palettes, including Sunset. Download a story, square or wide PNG. [Browse rendered layouts](images.md) or [copy a live embed](embeds.md).`);

const liveBento = `${site}/api/card?username=${login}&year=2026&style=bento&theme=festival&size=embed`;
page('embeds', 'README and web embeds', `![Bento preview and embed controls](screenshots/embed.png)

Select **README (Markdown)**, **HTML** or **Image URL** in the [studio](${profile}). This live embed refreshes independently of the dated files. GitHub may cache it.

## GitHub profile README

\`\`\`markdown
[![${login} · GitHub Wrapped 2026](${liveBento})](${profile})
\`\`\`

## Website

\`\`\`html
<a href="${profile}">
  <img src="${liveBento.replaceAll('&', '&amp;')}" alt="${login} · GitHub Wrapped 2026" width="600">
</a>
\`\`\`

[Open the live image](${liveBento})

[Browse all four rendered layouts](images.md)`);
const badges = [
    ['2026 contributions', s.total], ['Active days', s.activeDays],
    ['Longest streak', s.longestStreak + ' days'], ['Current stars', s.stars],
    ['Public repositories', s.repositories]
].map(([label, value]) => {
    const url = 'https://img.shields.io/badge/' + label.replaceAll(' ', '_') + '-' + String(value).replaceAll(' ', '_') + '-217a49';
    const alt = `${label} · ${value} as of ${date}`;
    return `![${alt}](${url})${embed(alt, url)}`;
});
page('badges', 'Badges', `## Account snapshot

These badges contain fixed values from the public snapshot. Stars and repository counts cover all creation years.

${badges.join('\n\n')}

## Live project status

[![Validation](${project}/actions/workflows/ci.yml/badge.svg?branch=main)](${project}/actions/workflows/ci.yml)

The validation badge tracks GitHub-Wrapped on main. It measures project CI only.${embed('Validation', project + '/actions/workflows/ci.yml/badge.svg?branch=main')}`);
page('images', 'Shareable images', `Save an SVG or PNG below, or customize a card on the [profile](${profile}). The links follow the latest refresh on main. Use a commit permalink to freeze a snapshot.

${images.join('\n\n')}`);
await renderShowcase({ site, profile, story, compare, accounts, cards, save });
save('README.md', `# ${login} · 2026

Public GitHub data as of **${date} UTC** at ${captured}. Calendar through ${s.asOf}. Interactive pages and project badges change over time.

[Dashboard](${profile}) · [Watch the story](${story}) · [Compare with ${other}](${compare})

![2026 overview](og.svg)

## Explore the snapshot

${pages.join('\n')}

## Refresh

[Refresh 2026 showcase](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/actions/workflows/showcase.yml) runs daily at **00:00 Brasília time** (\`America/Sao_Paulo\`). GitHub [can delay or skip scheduled runs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). The calendar stays fixed to 2026. Each run rebuilds the dashboards, comparison, account badges, cards and images together. Project badges and live embeds update independently.

Each refresh creates a branch and lists **BrenoFariasdaSilva** as both assignee and requested reviewer on the PR. The workflow merges automatically after checks pass without waiting for a submitted review. If GitHub asks, review the generated changes and select **Approve workflows to run** on the PR. The [merge workflow](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/actions/workflows/showcase-merge.yml) requires successful validation, a passing Cloudflare Pages check and the original commit from the trusted refresh. It removes the branch after merging.

Generation has read-only access. Publication uses GitHub’s temporary repository token with **Allow GitHub Actions to create and approve pull requests** enabled. No workflow approves its own PR. No personal token or Pages secret is needed.

If a run fails, the previous snapshot stays published. Resolve any open refresh PR first. For a stale base or an expired commit marker (seven days), close the superseded PR, delete its branch and use **Run workflow** on \`main\` for a fresh snapshot.

### Local refresh

From the repository root with Node 22.12+ or 24, run

\`\`\`sh
npm ci
npx playwright install chromium
npm run build
node scripts/showcase.mjs
npm test
\`\`\`

The generator reads both public contribution calendars and paginated repository lists anonymously. It renders the local production build in Chromium with those same results and public avatars. No demo fallback is used. Live links can change independently.

Compare the totals in [both daily series](comparison.csv) with [Breno’s calendar](https://github.com/users/${login}/contributions?from=2026-01-01&to=${s.asOf}) and [Manoel’s calendar](https://github.com/users/${other}/contributions?from=2026-01-01&to=${s.asOf}). Review repository totals, images and the generated diff before publishing.
`);

await mkdir(dir + '/screenshots', { recursive: true });
for (const [file, data] of output) await writeFile(dir + '/' + file, data);
