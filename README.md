# dakotalafeber.dev

Interactive portfolio for DaKota LaFeber, built as a dependency-free static site.

## Run locally

```bash
npm run dev
```

Then open `http://localhost:4173`.

## Deploy

The repository is ready for GitHub Pages. `CNAME` points Pages to `dakotalafeber.dev`.
Set the Pages source to the repository root on the default branch, then configure the domain's DNS records to point to GitHub Pages.

## Content model

- GitHub profile and repositories are loaded live from the public GitHub API.
- The "Recent activity" section streams the public events feed (pushes, pull requests, issues, stars, forks, releases) from `/users/Slay3r00/events/public`. GitHub keeps roughly 90 days of public events. Pull request titles are looked up separately because the events feed omits them.
- Local fallback snapshots keep the project grid and activity log usable during API rate limits (60 requests/hour per IP, unauthenticated) or network failures. The status pill under each section shows whether data is live or cached.
- Career and certification data is curated from DaKota's public LinkedIn profile and BBS Radio TV profile.

## Editing

- Main content: `index.html`
- Visual system: `styles.css`
- GitHub data and interactions: `script.js`
- Generated hero artwork: `assets/forensic-map.webp` (hero background) and `assets/forensic-map-og.jpg` (1200×630 social preview)
