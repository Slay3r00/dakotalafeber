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
- A local fallback snapshot keeps the project grid usable during API rate limits or network failures.
- Career and certification data is curated from DaKota's public LinkedIn profile and BBS Radio TV profile.

## Editing

- Main content: `index.html`
- Visual system: `styles.css`
- GitHub data and interactions: `script.js`
- Generated hero artwork: `assets/forensic-map.png`
