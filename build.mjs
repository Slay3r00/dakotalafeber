import { mkdir, rm, cp, readFile, writeFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const dist = join(root, 'dist');
// Files nothing links to. Everything else is found by following references from index.html.
const standalone = ['robots.txt', 'sitemap.xml', 'CNAME', '.nojekyll', 'vendor/three.LICENSE.txt'];
const patterns = {
  '.html': /(?<=(?:src|href)=")(?!https?:|mailto:|data:|#)[^"]+(?=")/g,
  '.css': /(?<=url\(")(?!https?:|data:)[^"]+(?="\))/g,
  '.js': /(?<=(?:from |import\()')\.\/[^']+(?=')/g,
  '.mjs': /(?<=(?:from |import\()')\.\/[^']+(?=')/g,
};
const published = new Map();

// Copies one file and everything it uses, and adds ?v=<content hash> to each reference.
// A changed file therefore always gets a new address, and browsers never mix versions.
async function publish(file) {
  if (!published.has(file)) published.set(file, (async () => {
    let content = await readFile(join(root, file)).catch(() => { throw new Error(`Missing file: ${file}`); });
    const pattern = patterns[extname(file)];
    if (pattern) {
      const text = content.toString();
      const versions = new Map();
      for (const [reference] of text.matchAll(pattern)) versions.set(reference, await publish(reference.replace(/^\.\//, '').split('?')[0]));
      content = text.replace(pattern, reference => `${reference.split('?')[0]}?v=${versions.get(reference)}`);
      await mkdir(dirname(join(dist, file)), { recursive: true });
      await writeFile(join(dist, file), content);
    }
    return createHash('sha256').update(content).digest('hex').slice(0, 8);
  })());
  return published.get(file);
}

// Start from an empty dist so removed files do not linger in the deploy.
await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, 'vendor'), { recursive: true });
await cp(join(root, 'assets'), join(dist, 'assets'), { recursive: true });
await copyFile(join(root, 'favicon.svg'), join(dist, 'favicon.svg'));
await Promise.all(standalone.map(file => copyFile(join(root, file), join(dist, file))));
await publish('index.html');
console.log(`Portfolio built: ${published.size} linked files checked and versioned.`);
