import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const all = pattern => [...html.matchAll(pattern)];
const plain = text => text.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

test('every mention of the current job agrees with the first timeline row', () => {
  const [, title, place] = /class="timeline-role">\s*<h3>(.*?)<\/h3>\s*<p>(.*?)<\/p>/s.exec(html);
  const company = place.split(' · ')[0];
  const [, heroTitle, heroCompany] = /class="identity-lines">\s*<span>(.*?)<\/span>\s*<strong>(.*?)<\/strong>/s.exec(html);
  assert.equal(heroTitle.toLowerCase(), title.toLowerCase());
  assert.equal(heroCompany.toLowerCase(), company.toLowerCase());
  const [, intro] = /class="intro-role">(.*?)</.exec(html);
  assert.equal(intro, `${title} · ${company}`);
  assert(/name="description"\s+content="([^"]*)"/.exec(html)[1].includes(`${title} at ${company}`));
});

test('credential totals match the cards, and every card has a complete record', () => {
  const cards = all(/<button class="credential-card[\s\S]*?<\/button>/g).map(([card]) => card);
  assert.equal(Number(/All credentials <span>(\d+)</.exec(html)[1]), cards.length);
  assert.equal(Number(/metric-value">(\d+)<\/span>\s*<p>field credentials/.exec(html)[1]), cards.length);
  const categories = new Set(all(/<button type="button"[^>]* data-category="([^"]+)"/g).map(match => match[1]));
  for (const card of cards) {
    assert(categories.has(/data-category="([^"]+)"/.exec(card)[1]), card);
    for (const part of [/data-code="[^"]+"/, /credential-year">[^<]+</, /<strong>[^<]+</, /<em>[^<]+</, /credential-record" hidden><span>[^<]+</]) assert.match(card, part);
    const url = /data-url="([^"]+)"/.exec(card);
    if (url) assert.equal(new URL(url[1]).protocol, 'https:');
  }
});

test('the saved list of merged pull requests is complete and matches the number shown', () => {
  const rows = all(/<li><a href="(https:\/\/github\.com\/[^"]+\/pull\/\d+)"[^>]*><time datetime="(\d{4}-\d\d-\d\d)">/g);
  const [, total, latest] = /id="merged-count">(\d+) MERGED · LATEST (\d+)</.exec(html);
  assert.equal(rows.length, Number(latest));
  assert.equal(/id="metric-merged">(\d+)</.exec(html)[1], total);
  const dates = rows.map(row => row[2]);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test('the security policy allows the inline script, and nothing else is inline', () => {
  const scripts = all(/<script>([\s\S]*?)<\/script>/g);
  assert.equal(scripts.length, 1);
  assert(html.includes(`'sha256-${createHash('sha256').update(scripts[0][1]).digest('base64')}'`));
  assert.equal(all(/\s(?:style|on\w+)="/g).length, 0);
});

test('ids are unique and in-page links have a target', () => {
  const ids = all(/\sid="([^"]+)"/g).map(match => match[1]);
  assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), []);
  for (const [, target] of all(/href="#([^"]+)"/g)) assert(ids.includes(target), `#${target}`);
  assert(plain(/<title>(.*?)<\/title>/.exec(html)[1]).length < 65);
});
