import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

const fixture = name => readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8');
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

// Every request that leaves the test server is answered here, so results never depend on the network.
export async function offline(page, { github = true } = {}) {
  await page.route(url => url.hostname !== '127.0.0.1', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'avatars.githubusercontent.com') return route.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: pixel });
    if (url.hostname !== 'api.github.com') return route.fulfill({ contentType: 'text/css', body: '' });
    if (!github) return route.fulfill({ status: 403, body: '{}' });
    const file = url.pathname.startsWith('/search/') ? 'merged.json' : url.pathname.endsWith('/repos') ? 'repos.json' : 'profile.json';
    return route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: fixture(file) });
  });
}

// Visits normally begin in the 3D office. Tests begin at the desktop unless they set `startAt: 'office'`.
export const test = base.extend({
  startAt: ['desktop', { option: true }],
  page: async ({ page, startAt }, use) => {
    if (startAt === 'desktop') await page.addInitScript(() => sessionStorage.setItem('dakota-office-visited', 'yes'));
    const problems = [];
    page.on('pageerror', error => problems.push(error.message));
    page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
    await offline(page);
    await use(page);
    expect(problems, 'the page reported errors').toEqual([]);
  },
});
export { expect };

export const app = (page, name) => page.locator(`#${name}-app`);
export const openApp = async (page, target, name = target) => {
  await page.evaluate(value => document.dispatchEvent(new CustomEvent('desktop:launch', { detail: { target: value } })), target);
  await expect(app(page, name)).toBeVisible();
  await page.waitForFunction(() => document.getAnimations().every(item => item.playState !== 'running' || !Number.isFinite(item.effect?.getComputedTiming().endTime)));
};
export const box = locator => locator.evaluate(async element => {
  await Promise.allSettled(element.getAnimations().map(animation => animation.finished));
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left: Math.round(left), top: Math.round(top), width: Math.round(width), height: Math.round(height) };
});
export const scrollTop = page => page.evaluate(() => Math.round(document.querySelector('.portfolio-window-body').scrollTop));
