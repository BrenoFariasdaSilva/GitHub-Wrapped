<div align="center">
  
# [GitHub-Wrapped](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped) <img src="https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/blob/d4173c3b2249a77b6b1a223b86e801ea2042eddc/.assets/Icons/GitHub%20Colored%20Icon.svg"  width="3%" height="3%">

</div>

<div align="center">
  
---

An interactive GitHub Year in Review built with Angular, featuring personalized developer statistics, contribution heatmaps, animated stories, customizable shareable cards, profile comparisons, and local activity dashboards.
  
---

</div>

<div align="center">

![GitHub Code Size in Bytes](https://img.shields.io/github/languages/code-size/BrenoFariasdaSilva/GitHub-Wrapped)
![GitHub Commits](https://img.shields.io/github/commit-activity/t/BrenoFariasdaSilva/GitHub-Wrapped/main)
![GitHub Last Commit](https://img.shields.io/github/last-commit/BrenoFariasdaSilva/GitHub-Wrapped)
![GitHub Forks](https://img.shields.io/github/forks/BrenoFariasdaSilva/GitHub-Wrapped)
![GitHub Language Count](https://img.shields.io/github/languages/count/BrenoFariasdaSilva/GitHub-Wrapped)
![GitHub License](https://img.shields.io/github/license/BrenoFariasdaSilva/GitHub-Wrapped)
![GitHub Stars](https://img.shields.io/github/stars/BrenoFariasdaSilva/GitHub-Wrapped)
![GitHub Contributors](https://img.shields.io/github/contributors/BrenoFariasdaSilva/GitHub-Wrapped)
![GitHub Created At](https://img.shields.io/github/created-at/BrenoFariasdaSilva/GitHub-Wrapped)
[![Open Issues](https://img.shields.io/github/issues/BrenoFariasdaSilva/GitHub-Wrapped)](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/issues)
[![Closed Issues](https://img.shields.io/github/issues-closed/BrenoFariasdaSilva/GitHub-Wrapped)](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/issues?q=is%3Aissue+is%3Aclosed)
[![Open Pull Requests](https://img.shields.io/github/issues-pr/BrenoFariasdaSilva/GitHub-Wrapped)](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/pulls)
[![Closed Pull Requests](https://img.shields.io/github/issues-pr-closed/BrenoFariasdaSilva/GitHub-Wrapped)](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/pulls?q=is%3Apr+is%3Aclosed)
[![Monthly Commits](https://img.shields.io/github/commit-activity/m/BrenoFariasdaSilva/GitHub-Wrapped/main)](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/commits)
[![Merged PRs](https://img.shields.io/github/issues-search/BrenoFariasdaSilva/GitHub-Wrapped?query=is%3Apr%20is%3Amerged&label=merged%20PRs&color=blue)](https://github.com/BrenoFariasdaSilva/GitHub-Wrapped/pulls?q=is%3Apr+is%3Amerged)
![Purpose](https://img.shields.io/badge/Purpose-GitHub%20Year%20in%20Review-6f42c1)
![Workflow](https://img.shields.io/badge/Workflow-Conventional%20Commits-227c4a)
![wakatime](https://wakatime.com/badge/github/BrenoFariasdaSilva/GitHub-Wrapped.svg)

![Angular](https://img.shields.io/badge/Angular-20.3-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-339933?logo=nodedotjs&logoColor=white)
![GraphQL](https://img.shields.io/badge/GraphQL-E10098?logo=graphql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-Browser%20Tests-2EAD33)

</div>

## Try GitHub Wrapped

Open [GitHub Wrapped on Pages](https://github-wrapped-e83.pages.dev/), use the **Edition year** dropdown in the header (2008 through the current UTC year, selected by default), enter a public GitHub username and choose **Unwrap**. Skip to cards to download a PNG, copy Markdown or open the full dashboard. Open an earlier edition such as [/2024](https://github-wrapped-e83.pages.dev/2024) to keep that calendar year through stories, profiles, comparisons and the return home. Repository metrics remain a current snapshot. Visitors never need to sign in. **Watch a demo** uses labeled synthetic data.

### [2026 showcase · BrenoFariasDaSilva](examples/2026/BrenoFariasdaSilva/README.md)

[Profile dashboard](examples/2026/BrenoFariasdaSilva/overview.md) · [Story](examples/2026/BrenoFariasdaSilva/story.md) · [Compare with ManoelCampos](examples/2026/BrenoFariasdaSilva/compare.md) · [Open live comparison](https://github-wrapped-e83.pages.dev/compare?a=BrenoFariasDaSilva&b=ManoelCampos&year=2026)

Explore the [calendar](examples/2026/BrenoFariasdaSilva/heatmap.md), [streaks](examples/2026/BrenoFariasdaSilva/streaks.md), [monthly and weekday activity](examples/2026/BrenoFariasdaSilva/activity.md), [stars](examples/2026/BrenoFariasdaSilva/repositories.md) and [languages](examples/2026/BrenoFariasdaSilva/languages.md). Copy [badges](examples/2026/BrenoFariasdaSilva/badges.md) or [live embeds](examples/2026/BrenoFariasdaSilva/embeds.md), download [SVG and PNG cards](examples/2026/BrenoFariasdaSilva/images.md), or [refresh the snapshot](examples/2026/BrenoFariasdaSilva/README.md#refresh).

## Cloudflare Pages

Connect the repository with production branch `main`, root directory at the repository root, Node 22.12+ or 24, build command `npm run build` and output `dist/git-wrapped/browser`. Pages compiles the root `functions/` directory separately. The build copies `public/_routes.json` so only API paths invoke Functions. Keep Angular SPA fallback enabled. Check JSON at [/api/config](https://github-wrapped-e83.pages.dev/api/config), a real profile and a card on each preview.

**No secrets or bindings are needed.** Leave both production and preview environments free of credentials, including build variables. Never put a token in Angular, CI or a Pages build. If a future provider needs authentication, use a separate production-only Worker with an encrypted runtime secret and a dedicated public-read-only identity without private access. Never bind it to previews. Check [environment bindings](https://developers.cloudflare.com/pages/functions/bindings/) before enabling untrusted branch builds. CI uses read-only checkout without persisted credentials and fixture tests.

Pages reads GitHub’s public contribution calendar and repository listing anonymously. It counts each classified repository once by primary language. Commit-only counts are unavailable. GitHub can throttle requests or change markup. The service rejects incomplete calendars, mismatched repository totals and profiles above 300 public repositories (10 pages). Each lookup has a 15-second timeout and an 800,000-byte cap per upstream response. There is no synthetic fallback for a real username.

[Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/) include 100,000 requests per day and 10 ms CPU per invocation. Large profiles may exceed CPU limits. Featured cards load lazily, two at a time. Switching editions within a minute temporarily uses linked artwork until the next preview window. Browsers can reuse successful SVGs for five minutes. Each isolate runs up to four distinct lookups and queues four more for at most four seconds. Up to seven additional requests can share each username/year lookup. The handler stops waiting after 16 seconds of active work. Excess demand returns 503. Each isolate caches up to 64 public results by username and year for 15 minutes, and permits 12 stats requests and 12 SVG requests per client per minute. Both SVG routes share a counter. A combined ceiling of 12 upstream lookups per client per minute still applies. The browser reuses up to 16 successful or pending username/year lookups in memory for five minutes and drops failures. Client IPs stay in memory until the first lookup in a new minute or isolate disposal. This best-effort limiter resets across isolates. Pages disables the installation dashboard, feed and writes. Public usernames appear in request paths or queries and may appear in infrastructure logs. Avatar images load directly from GitHub.

## Table of Contents
- [GitHub-Wrapped ](#github-wrapped-)
  - [Table of Contents](#table-of-contents)
  - [Introduction](#introduction)
  - [Features](#features)
  - [Requirements](#requirements)
  - [Setup](#setup)
    - [Clone the repository](#clone-the-repository)
  - [Installation](#installation)
    - [Dependencies](#dependencies)
    - [Real GitHub Data](#real-github-data)
  - [Usage](#usage)
    - [Run the Application](#run-the-application)
    - [Commands](#commands)
    - [Docker](#docker)
  - [Architecture](#architecture)
    - [Routes](#routes)
    - [API](#api)
  - [Data Semantics and Limitations](#data-semantics-and-limitations)
  - [Results and Validation](#results-and-validation)
  - [How to Cite?](#how-to-cite)
  - [Contributing](#contributing)
  - [Collaborators](#collaborators)
  - [Attribution](#attribution)
  - [License](#license)
    - [Apache License 2.0](#apache-license-20)

## Introduction

An independent Angular recreation of the publicly visible features of [git-wrapped.com](https://git-wrapped.com/) (2026 edition, inspected December 4, 2026). It is not the original site's source code, affiliated with GitHub, or a pixel-certified clone. The design, card art, and application implementation are original. No original analytics database, visitor data, sponsor contract, or private API has been copied.

## Features

- Responsive landing page, featured profiles, a year selector and direct edition links (2008 through current UTC year).
- Timed story chapters (intro, contributions, streak, best month, best weekday, stars, languages, activity rank/power, optional sponsor, cards). Manual progress selection, pause, keyboard arrows, space, escape, touch swipe, reduced-motion preference.
- Contribution heatmap, monthly and weekday bar charts, active days, exact streak dates, separate commit contribution count where available.
- Public profile pages with all four card layouts (Bento, Poster, Headline, OG), five palettes, and export sizes: story 1080 × 1920, square 1080 × 1080, wide 1200 × 900, plus 1200 × 630 embed.
- Actual PNG export using browser Canvas, local SVG rendering without cross-origin images, live SVG README/HTML embeds, clipboard and native sharing where supported.
- Side-by-side comparison with four metric categories, ties, per-profile heatmaps and direct story links.
- Node only. Interactive geographic globe (drag, keyboard rotation, Ctrl/Cmd + scroll zoom), local analytics by country, source, device and public recent feed. Period filters and 15-second refresh. Country markers require a trusted proxy; unknown countries are not guessed.
- Node only. Optional sponsor page and story placement. No original sponsor logos or live sponsor service included.
- Explicit error states; pagination, request coalescing on Node, bounded TTL cache, timeouts and rate limiting.
- No Angular UI library or chart dependency; all components are standalone, loaded via Angular Router. Backend uses Node's standard library.

## Requirements

Requires Node.js **22.12+** (or Node 20.19+/24+), npm, and an internet connection to install dependencies. On macOS, install a compatible Node.js version with Homebrew or nvm if necessary.

- Git, to clone the repository.
- A modern web browser.
- A public-data-only GitHub token for local Node GraphQL statistics (not required for the demo).
- Docker, optionally, for containerized deployment.

## Setup

### Clone the repository

1. Clone the repository with the following command:

   ```bash
   git clone https://github.com/BrenoFariasdaSilva/GitHub-Wrapped.git
   cd GitHub-Wrapped
   ```

## Installation

### Dependencies

1. Install the project dependencies:

   ```bash
   npm install
   ```

2. Create the local environment configuration:

   ```bash
   [ -e .env ] || cp .env.example .env
   ```

### Real GitHub Data

The following steps apply only to the standalone Node server. Skip them for Pages.

1. Create a dedicated **public-data-only** GitHub personal access token (classic token with public read access, or an equivalent supported token with no private repository/organization access). See [GitHub authentication](https://docs.github.com/en/graphql/guides/forming-calls-with-graphql#authenticating-with-graphql). Do not grant `repo` or private organization access. Do not use a token that has private repository permissions; the contribution calendar can reflect the viewer's visibility. Prefer a separate service account with no private access.
2. Set `GITHUB_TOKEN` in `.env`. This variable is consumed only by the Node.js server; it is never compiled into the frontend.
3. Restart `npm start`, enter any public GitHub username, and choose a year. End users do not authenticate.

The original reference also has a public [MIT-licensed API repository](https://github.com/gabriel-pineda/git-wrapped-api); this project uses an independently implemented GitHub GraphQL provider and does not depend on that site's deployed API.

## Usage

### Run the Application

In order to run the project, run the following command:

```bash
npm start
```

`npm start` opens <http://localhost:4200> in your default browser when the development server is ready. The local API listens on port 3000; the Angular development server proxies `/api/**`. The **Watch a demo** link and demo comparison work without a GitHub token. No actual GitHub data is simulated or substituted when an API request fails.

### Commands

```bash
npm test                 # Dependency-free Node unit + HTTP integration tests
npm run build            # Angular production AOT build
npm run serve            # Serve built frontend and API on :3000
npm run start:ui         # Angular development server only
node --env-file-if-exists=.env server/index.mjs        # Node API only
npx playwright install chromium
npm run test:e2e         # Desktop + mobile Chromium browser tests
```

### Docker

```bash
docker build -t git-wrapped-angular .
docker run --rm -p 3000:3000 --env-file .env -v wrapped-data:/app/data git-wrapped-angular
```

For public deployment, serve behind HTTPS and a reverse proxy, restrict the token, and provide persistent writable `DATA_DIR` if needed. The default development proxy expects the API at `localhost:3000`; if you change `PORT`, update `proxy.conf.json` accordingly. The Node API and static UI can be served on the same origin in production. The local rate limiter uses connection IP temporarily in memory (not persisted); behind a proxy, configure per-client rate limiting at that trusted proxy. The JSON analytics store is intended for one Node instance, not concurrent multi-instance writes; use a database for multi-instance deployments. No server-side account/session system or actual sponsor-payment flow is included.

## Architecture

```text
src/app/
  core/              HTTP adapter and navigation helpers
  shared/            Forms, charts, globe, card studio, navigation
  pages/             Landing, story, public profile, compare, guide, sponsor
server/
  public.mjs         Anonymous Pages and showcase data source
  github.mjs         Node GitHub GraphQL integration and cache
  activity.mjs       Privacy-aware local activity aggregation
  index.mjs          HTTP API + static SPA server
  dev.mjs            Development process launcher
shared/
  stats.mjs          Pure UTC statistics and deterministic demo model
  card.mjs           Shared SVG card renderer used by UI and server
  *.d.mts            TypeScript contracts for the shared modules
public/              Static local world geometry and favicon
tests/              Node tests + Playwright browser tests
```

### Routes

| URL | Description |
| --- | --- |
| `/`, `/2025`, `/2026` | Landing / edition selection |
| `/story/2025/octocat` | Story for a public user and year |
| `/2026?u=octocat` or `/2026/octocat` | Reference-compatible story links |
| `/story/2025/demo?mock=1` | Offline synthetic demo |
| `/profiles/octocat?year=2025` | Public profile and card studio |
| `/compare?a=octocat&b=torvalds&year=2025` | Compare two users |
| `/compare?mock=1&year=2025` | Synthetic comparison |
| `/guide`, `/github-wrapped-2026`, `/sponsor` | Information |

### API

| Method and path | Purpose |
| --- | --- |
| GET `/api/health` | Liveness |
| GET `/api/config` | Current year and optional public sponsor metadata |
| GET `/api/stats?username=octocat&year=2025` | Public statistics (Node GraphQL requires a public-only token) |
| GET `/api/demo?year=2025&variant=1` | Deterministic demo |
| GET `/api/card?username=octocat&year=2025&style=bento&theme=festival&size=embed` | Live SVG card |
| GET `/api/github/wrapped-card?...` | Compatibility alias (SVG, not the original image API) |
| GET `/api/activity?period=7d` | Node only. Aggregated local wrap activity (1d, 7d, 30d) |
| POST `/api/activity` | Node only. Register a successfully loaded public user with explicit feed opt-in |

## Data Semantics and Limitations

- GitHub's calendar counts contributions (commits, pull requests, issues, etc.). The reference often labels this number “commits”; we deliberately distinguish it from `totalCommitContributions`. Calendar totals and streaks refer to the selected year; the current year ends at today's UTC date. The weekday peak is the total across all instances of a weekday, not the average per instance.
- Stars and languages are current snapshots across the account's owned public repositories, not a record of stars gained or code written in the chosen year. On Node, language percentages use the full returned code-byte total; top five are displayed. GitHub limits each repository's language connection to the first 100 language entries. Repositories are paginated up to 5,000; exceeding the limit returns an explicit error. Forks owned by the user are included.
- Calendar counts may include anonymised private contribution counts if publicly displayed by the profile. For Node, a public-only operator credential is required to avoid exposing private data. No private repository names or source code are requested.
- Activity ranks and power titles are heuristic. No global GitHub activity distribution is available, so ranks are labelled estimates, not factual percentile claims.
- The Node analytics dashboard is for **this installation** only. The original site's live users, PostHog data, and global count are unavailable. The total is wrap events, not unique users. Recent usernames are opt-in, retained up to 30 days (with a 20,000-event capacity). IP addresses are not written to analytics storage. Country data is disabled unless the operator sets `COUNTRY_HEADER` behind a trusted proxy that strips untrusted values. A local counter is not fraud-proof, and is not a concurrent-session count.
- The original's exact animation timings, proprietary fonts/assets, original 2025 layout, exact theme colours and percentile algorithm are not reproduced verbatim. Older editions use the same Angular visual system. Featured thumbnails use live cards on Pages and on Node with a configured public-only token; decorative artwork is the fallback and does not display fabricated real profile stats. The original sponsor payment, feature-request portal, and global data are not cloned.
- PNG files contain the selected native pixel dimensions. Live embed uses SVG rather than server-side PNG; PNG export works in-browser. For README embeds, the installation needs a public HTTPS URL accessible to GitHub's image proxy.

## Results and Validation

- At the December 11, 2026 integration checkpoint (`2fd6389`), the committed `package-lock.json` installed with `npm ci`; 51 Node tests, the TypeScript check, Angular AOT build, 26 desktop/mobile Chromium tests, and the Docker image build passed in GitHub Actions. A separate local container smoke test confirmed non-root runtime and health, demo, and deep-link routes. All 80 layout/theme/size SVG cards were decoded and rasterized to PNG at their native dimensions during integration.
- These automated checks use fixtures or demo data. CI does not run live GitHub integration. A December 11 follow-up with a public-data-only token verified 2025 and 2026 statistics for two public accounts, direct GraphQL commit and public-repository counts, a live story and comparison, SVG card output, and a 1080 × 1920 browser PNG export. Run the commands above to validate a new checkout; use a public-data-only `GITHUB_TOKEN` in the ignored local `.env` for live checks.
- The original site was inspected through its public landing page, public profile pages, guide, and API source; client-rendered animation pixels could not be inspected directly. This is a feature-oriented reimplementation, not a verified pixel-perfect clone.

## How to Cite?

If you use GitHub-Wrapped in your research, please cite it using the following BibTeX entry:

```bibtex
@misc{softwaregithubwrapped:2026,
  title = {GitHub-Wrapped: An Interactive GitHub Year in Review},
  author = {Breno Farias da Silva},
  year = {2026},
  howpublished = {https://github.com/BrenoFariasdaSilva/GitHub-Wrapped}
}
```

If you find this repository valuable, please don't forget to give it a ⭐ to show your support! Contributions are highly encouraged, whether by creating issues for feedback or submitting pull requests (PRs) to improve the project. For details on how to contribute, please refer to the [Contributing](#contributing) section below.

Thank you for your support and for recognizing the contribution of this tool to your work!

## Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

Please follow the guidelines below when contributing to this repository.

1. **Set Up Your Environment:** Follow the [Setup](#setup) instructions.

2. **Make Your Changes:**
   - **Create a Branch:** `git checkout -b feature/YourFeatureName`
   - **Implement and Test:** Ensure your changes work correctly.
   - **Commit Your Changes:** Follow the [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) specification:

     ```text
     <type>[optional scope][!]: <description>
     ```

     Examples:
     - Features: `git commit -m "feat(story): add a yearly contribution chapter"`
     - Bug fixes: `git commit -m "fix(stats): correct leap-year streak calculation"`
     - Documentation: `git commit -m "docs(readme): update installation instructions"`
     - Refactoring: `git commit -m "refactor(charts): simplify contribution chart rendering"`
     - Tests: `git commit -m "test(cards): validate embed dimensions"`

     Use `!` or a `BREAKING CHANGE:` footer to indicate breaking changes.

3. **Submit Your Contribution:**
   - Push your branch: `git push -u origin feature/YourFeatureName`
   - Open a pull request describing your changes and relevant tests.

4. **Stay Engaged:** Respond to review feedback and make any necessary adjustments.

5. **Celebrate:** Once your pull request is merged, your contribution becomes part of the project!

## Collaborators

We thank the following people who contributed to this project:

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/BrenoFariasdaSilva" title="Breno Farias da Silva">
        <img src="https://github.com/BrenoFariasdaSilva.png" width="100px;" alt="My Profile Picture"/><br>
        <sub>
          <b>Breno Farias da Silva</b>
        </sub>
      </a>
    </td>
  </tr>
</table>

## Attribution

Reference and inspiration: [GitHub Wrapped](https://git-wrapped.com/). GitHub is a trademark of its respective owner. Geographic outlines use Natural Earth low-resolution public-domain data ([naturalearthdata.com](https://www.naturalearthdata.com/about/terms-of-use/)), simplified and converted to local JSON. No original frontend code or proprietary artwork was incorporated.

## License

### Apache License 2.0

The repository template specifies the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) as the intended license for this project. The supplied application archive does not yet contain a `LICENSE` file. Before publishing, add the chosen license text to the repository and confirm that all third-party notices and attribution requirements are satisfied. The intended license does not apply to third-party trademarks or independently licensed assets.
