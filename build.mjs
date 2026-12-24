import { mkdir, rm, copyFile, cp, readFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const files = ['index.html', 'styles.css', 'refined.css', 'desktop.css', 'desktop.js', 'settings.css', 'settings.js', 'terminal.css', 'terminal.js', 'terminal-core.mjs', 'games.css', 'games.js', 'games-core.mjs', 'cursor.css', 'noscript.css', 'script.js', 'favicon.svg', 'robots.txt', 'sitemap.xml', 'CNAME', '.nojekyll'];
const html = await readFile(join(root, 'index.html'), 'utf8');
for (const [, reference] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  if (/^(https?:|mailto:)/.test(reference)) continue;
  await access(join(root, reference.split('?')[0]));
}
// Start from an empty dist so removed assets do not linger in the deploy.
await rm(join(root, 'dist'), { recursive: true, force: true });
await mkdir(join(root, 'dist'), { recursive: true });
await Promise.all(files.map(file => copyFile(join(root, file), join(root, 'dist', file))));
await cp(join(root, 'assets'), join(root, 'dist', 'assets'), { recursive: true });
console.log('Portfolio built: all local asset references verified.');
