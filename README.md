# dakotalafeber.dev

DaKota LaFeber's interactive portfolio: a small desktop that runs in the browser, with the portfolio, a profile browser, a terminal, three games and a settings app. It is plain HTML, CSS and JavaScript, with nothing to install in production.

Windows move, resize from any edge, snap to the sides of the screen and maximize at the top. The same works from the keyboard: on a title bar, the arrow keys move, Home and End snap, and Enter maximizes; on the lower right corner, the arrow keys resize.

## The office

Visits begin in a 3D home office. Click the floor, use the arrow keys or WASD, or pick a place from the buttons at the bottom, and he walks there. Sit down at the computer, choose "Use the computer", and the monitor grows into the desktop. The house button in the taskbar goes back.

Some visits start at the desktop instead: a link to a section such as `/#credentials`, a refresh after reaching the desktop, a browser without 3D graphics or with data saving on, and anyone who turns off "Start in the office" in Settings. None of them download the office.

| File | What it does |
| --- | --- |
| `office.js`, `office.css` | Moves between the office and the desktop, and the buttons on top of the room |
| `office-scene.mjs` | Camera, walking, sitting, clicks and keys |
| `office-room.mjs` | The room, furniture, lights and screens |
| `office-figure.mjs` | The person and how he moves |
| `office-screen.mjs` | Paints the real desktop onto the monitor |
| `office-core.mjs` | Floor plan, route finding and button labels, with no drawing code |

The credentials on the wall and the projects on the case board are read from `index.html`, so they stay up to date by themselves. Everything is drawn in code with [Three.js](https://threejs.org), stored in `vendor/three.mjs`. After changing which parts of it are used in `vendor/three.entry.mjs`, or updating the package, run `npm run vendor`.

## Run it

```bash
npm run dev
```

Then open `http://localhost:4173`.

## Test it

```bash
npm install
npm test
npx playwright install chromium
npm run test:browser
```

- `npm test` checks the office, game, terminal and settings logic, and that the page's content agrees with itself.
- `npm run test:browser` checks the office, desktop, portfolio and accessibility in a real browser. It starts its own server and never contacts GitHub. To use a browser you already have, set `BROWSER_PATH` to its executable and skip the Playwright download.

## Build and publish

```bash
npm run build
```

This writes the finished site to `dist/`. It follows every link from `index.html`, stops if a file is missing, and gives each file a version based on its content. Any static host can serve `dist/`. The current host reads the committed copy, so rebuild and commit `dist/` with every change.

## Where things are

| To change | Edit |
|---|---|
| Any text, job, credential or link | `index.html` |
| The portfolio's look | `portfolio.css` |
| Portfolio behavior and GitHub data | `script.js` |
| Windows, icons, taskbar and profile browser | `desktop.js`, `desktop.css` |
| Themes, wallpaper and preferences | `settings.js`, `settings.css`, `cursor.css` |
| Terminal | `terminal.js`, `terminal.css`, commands in `terminal-core.mjs` |
| Games | `games.js`, `games.css`, rules in `games-core.mjs` |
| The page shown without JavaScript | `noscript.css` |

`index.html` is the only place content lives. The terminal, the profile browser and the credential details all read from it. The first row of the timeline is the current job.

## GitHub data

Projects and merged pull requests load from the public GitHub API, which limits how often each visitor can ask. Saved copies are shown first and stay if GitHub is unavailable: projects in `script.js`, merged pull requests in `index.html`. The three project stories are written by hand in `index.html`.
