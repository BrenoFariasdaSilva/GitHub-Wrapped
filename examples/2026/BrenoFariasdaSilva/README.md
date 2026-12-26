# BrenoFariasDaSilva · 2026

Public GitHub data as of **2026-12-26 UTC** at 13:50:33. Calendar through 2026-12-26. Interactive pages and project badges change over time.

[Dashboard](https://github-wrapped-e83.pages.dev/profiles/BrenoFariasDaSilva?year=2026) · [Watch the story](https://github-wrapped-e83.pages.dev/story/2026/BrenoFariasDaSilva) · [Compare with ManoelCampos](https://github-wrapped-e83.pages.dev/compare?a=BrenoFariasDaSilva&b=ManoelCampos&year=2026)

![2026 overview](og.svg)

## Explore the snapshot

- [Year in code](overview.md)
- [Compare two profiles](compare.md)
- [Contribution heatmap](heatmap.md)
- [Streaks](streaks.md)
- [Monthly and weekday activity](activity.md)
- [Repositories and stars](repositories.md)
- [Primary languages](languages.md)
- [Story](story.md)
- [Installation activity](installation.md)
- [Activity tier](power.md)
- [Bento card](bento.md)
- [Poster card](poster.md)
- [Headline card](headline.md)
- [OG card](og.md)
- [Card studio](cards.md)
- [README and web embeds](embeds.md)
- [Badges](badges.md)
- [Shareable images](images.md)

## Refresh

[Refresh 2026 showcase](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/actions/workflows/showcase.yml) runs daily at **00:00 Brasília time** (`America/Sao_Paulo`). GitHub [can delay or skip scheduled runs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). The calendar stays fixed to 2026. Each run rebuilds the dashboards, comparison, account badges, cards and images together. Project badges and live embeds update independently.

Each refresh creates a branch and lists **BrenoFariasdaSilva** as both assignee and requested reviewer on the PR. The workflow merges automatically after checks pass without waiting for a submitted review. The refresh dispatches full validation directly on the generated commit, so no manual workflow approval is needed. The [reusable merge workflow](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/actions/workflows/showcase-merge.yml) requires successful validation, a passing Cloudflare Pages check and the original commit from the trusted refresh. It removes the branch after merging.

Generation has read-only access. Publication uses GitHub’s temporary repository token with **Allow GitHub Actions to create and approve pull requests** enabled. No workflow approves its own PR. No personal token or Pages secret is needed.

If a run fails, the previous snapshot stays published. Resolve any open refresh PR first. For a stale base or an expired commit marker (seven days), close the superseded PR, delete its branch and use **Run workflow** on `main` for a fresh snapshot.

### Local refresh

From the repository root with Node 22.12+ or 24, run

```sh
npm ci
npx playwright install chromium
npm run build
node scripts/showcase.mjs
npm test
```

The generator reads both public contribution calendars and paginated repository lists anonymously. It renders the local production build in Chromium with those same results and public avatars. No demo fallback is used. Live links can change independently.

Compare the totals in [both daily series](comparison.csv) with [Breno’s calendar](https://github.com/users/BrenoFariasDaSilva/contributions?from=2026-01-01&to=2026-12-26) and [Manoel’s calendar](https://github.com/users/ManoelCampos/contributions?from=2026-01-01&to=2026-12-26). Review repository totals, images and the generated diff before publishing.
