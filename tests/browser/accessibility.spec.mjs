import AxeBuilder from '@axe-core/playwright';
import { test, expect, openApp } from './helpers.mjs';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const check = async (page, selector) => {
  const { violations } = await new AxeBuilder({ page }).include(selector).options({ preload: false }).withTags(tags).analyze();
  expect(violations.map(item => `${item.id}: ${item.nodes[0].target.join(' ')} (${item.nodes.length})`)).toEqual([]);
};
const reveal = page => page.evaluate(() => document.querySelectorAll('.reveal').forEach(element => { element.style.transition = 'none'; element.classList.add('visible'); }));

for (const system of ['windows', 'linux']) {
  test(`the ${system} desktop has no accessibility violations`, async ({ page }) => {
    await page.addInitScript(theme => localStorage.setItem('dakota-desktop-settings', JSON.stringify({ theme, reduceMotion: true })), system);
    await page.goto('/');
    await check(page, 'body');
    await page.locator('#start-button').click();
    await check(page, '#start-menu');
  });
}
for (const theme of ['raw', 'light']) {
  test(`the portfolio has no accessibility violations in the ${theme === 'raw' ? 'dark' : 'light'} theme`, async ({ page }) => {
    await page.addInitScript(value => { localStorage.setItem('theme', value); localStorage.setItem('dakota-desktop-settings', '{"reduceMotion":true}'); }, theme);
    await page.goto('/');
    await openApp(page, 'portfolio');
    await reveal(page);
    await check(page, '#portfolio-app');
    await page.locator('.credential-card').first().click();
    await check(page, '#credential-modal');
  });
}
for (const [target, name] of [['github', 'browser'], ['linkedin', 'browser'], ['settings', 'settings'], ['mahjongg', 'mahjongg'], ['solitaire', 'solitaire'], ['mines', 'mines']]) {
  for (const system of ['windows', 'linux']) {
    test(`the ${target} window has no accessibility violations on ${system}`, async ({ page }) => {
      await page.addInitScript(theme => localStorage.setItem('dakota-desktop-settings', JSON.stringify({ theme })), system);
      await page.goto('/');
      await openApp(page, target, name);
      if (name === 'mines') await page.locator('#mine-40').click();
      await check(page, `#${name}-app`);
    });
  }
}

test('no text on the page is smaller than 12px', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await openApp(page, 'portfolio');
    const small = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(element => element.checkVisibility() && !element.closest('[aria-hidden="true"], script, style') && [...element.childNodes].some(node => node.nodeType === 3 && node.textContent.trim()) && parseFloat(getComputedStyle(element).fontSize) < 12).map(element => `${element.tagName}.${element.className} ${getComputedStyle(element).fontSize}`));
    expect([...new Set(small)]).toEqual([]);
  }
});
