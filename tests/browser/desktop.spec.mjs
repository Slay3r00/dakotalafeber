import { test, expect, app, openApp, box } from './helpers.mjs';

test('nothing opens by itself; icons select on one click and open on two', async ({ page }) => {
  await page.goto('/');
  await expect(app(page, 'portfolio')).toBeHidden();
  const icon = page.locator('#desktop-portfolio-icon');
  await icon.click();
  await expect(icon).toHaveClass(/selected/);
  await expect(app(page, 'portfolio')).toBeHidden();
  await page.waitForTimeout(600);
  await icon.dblclick();
  await expect(app(page, 'portfolio')).toBeVisible();
});

test('the desktop introduces its owner and offers a way in at every size', async ({ page }) => {
  for (const [width, height] of [[1920, 1080], [1440, 900], [1024, 768], [844, 390], [390, 844], [360, 640], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const intro = page.locator('.desktop-intro');
    await expect(intro.getByRole('heading', { name: 'DaKota LaFeber' })).toBeInViewport({ ratio: 1 });
    await expect(intro.getByRole('button', { name: 'Open my portfolio' })).toBeInViewport({ ratio: 1 });
    const area = await box(intro);
    for (const icon of await page.locator('.desktop-icons').all()) {
      const { left, top, width: w, height: h } = await box(icon);
      expect(left + w <= area.left || top + h <= area.top, `an icon overlaps the introduction at ${width}x${height}`).toBe(true);
    }
  }
  await page.getByRole('button', { name: 'Open my portfolio' }).click();
  await expect(app(page, 'portfolio')).toBeVisible();
});

test('a window returns to its size after the browser shrinks and grows', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'portfolio');
  const before = await box(app(page, 'portfolio'));
  await page.setViewportSize({ width: 700, height: 500 });
  const small = await box(app(page, 'portfolio'));
  expect(small.width).toBeLessThanOrEqual(700);
  expect(small.top + small.height).toBeLessThanOrEqual(460);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => box(app(page, 'portfolio'))).toEqual(before);
});

test('a dragged window keeps its place and size through a resize', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.querySelector('[data-terminal-open]').click());
  const start = await box(app(page, 'terminal'));
  await page.mouse.move(start.left + 200, start.top + 15);
  await page.mouse.down();
  await page.mouse.move(start.left + 290, start.top + 75, { steps: 6 });
  await page.mouse.up();
  const moved = await box(app(page, 'terminal'));
  expect([moved.left - start.left, moved.top - start.top]).toEqual([90, 60]);
  await page.setViewportSize({ width: 760, height: 560 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => box(app(page, 'terminal'))).toEqual(moved);
});

const drag = async (page, from, to, { release = true } = {}) => {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 8 });
  if (release) await page.mouse.up();
};

test('windows resize from every edge, stop at a minimum, and keep the size', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'settings');
  const settings = app(page, 'settings');
  const start = await box(settings);
  const right = start.left + start.width, bottom = start.top + start.height;
  await drag(page, [right - 2, start.top + 200], [right + 98, start.top + 200]);
  await drag(page, [start.left + 2, bottom - 2], [start.left - 58, bottom - 42]);
  const larger = { left: start.left - 60, top: start.top, width: start.width + 160, height: start.height - 40 };
  expect(await box(settings)).toEqual(larger);
  await page.setViewportSize({ width: 760, height: 560 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => box(settings)).toEqual(larger);
  await drag(page, [larger.left + larger.width - 8, larger.top + larger.height - 8], [larger.left + 5, larger.top + 5]);
  expect(await box(settings)).toEqual({ left: larger.left, top: larger.top, width: 340, height: 240 });
});

test('the keyboard can resize, snap and maximize a window', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'settings');
  const settings = app(page, 'settings');
  const start = await box(settings);
  await page.getByRole('button', { name: /^Resize settings/ }).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowUp');
  expect(await box(settings)).toEqual({ ...start, width: start.width + 10, height: start.height - 1 });
  await settings.locator('.portfolio-titlebar').focus();
  await page.keyboard.press('End');
  expect(await box(settings)).toEqual({ left: 720, top: 0, width: 720, height: 860 });
  await page.keyboard.press('Home');
  expect(await box(settings)).toEqual({ left: 0, top: 0, width: 720, height: 860 });
  await page.keyboard.press('Enter');
  expect(await box(settings)).toEqual({ left: 0, top: 0, width: 1440, height: 860 });
  await page.keyboard.press('Enter');
  expect(await box(settings)).toEqual({ ...start, width: start.width + 10, height: start.height - 1 });
});

test('dragging to an edge previews and snaps; pulling away restores the size', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'settings');
  const settings = app(page, 'settings');
  const start = await box(settings);
  const preview = page.locator('.snap-preview');
  await drag(page, [start.left + 200, start.top + 15], [2, 300], { release: false });
  await expect(preview).toHaveCSS('opacity', '1');
  await page.mouse.up();
  await expect(preview).toHaveCSS('opacity', '0');
  expect(await box(settings)).toEqual({ left: 0, top: 0, width: 720, height: 860 });
  await drag(page, [300, 15], [600, 115]);
  const pulled = await box(settings);
  expect([pulled.width, pulled.height, pulled.top]).toEqual([start.width, start.height, 100]);
  expect(pulled.left).toBeLessThan(600);
  expect(pulled.left + pulled.width).toBeGreaterThan(600);
  await drag(page, [600, 115], [700, 1]);
  expect(await box(settings)).toEqual({ left: 0, top: 0, width: 1440, height: 860 });
});

test('the portfolio follows the size of its window', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'portfolio');
  await expect(page.locator('.desktop-nav')).toBeVisible();
  const { left, top, width, height } = await box(app(page, 'portfolio'));
  await drag(page, [left + width - 2, top + 300], [left + 500, top + 300]);
  await expect(page.locator('.desktop-nav')).toBeHidden();
  await page.locator('.menu-toggle').click();
  await page.locator('.mobile-menu a[href="#credentials"]').click();
  await expect(page.locator('#credentials-title')).toBeInViewport();
  expect((await box(app(page, 'portfolio'))).height).toBe(height);
});

test('windows animate, except when reduced motion is on', async ({ page }) => {
  await page.goto('/');
  const count = () => page.evaluate(async () => {
    document.dispatchEvent(new CustomEvent('desktop:launch', { detail: { target: 'mines' } }));
    await Promise.resolve();
    const running = document.getElementById('mines-app').getAnimations().length;
    document.querySelector('#mines-app .window-close').click();
    return running;
  });
  expect(await count()).toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(count).toBe(0);
});

test('windows minimize to the taskbar, restore, maximize and close', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'portfolio');
  await page.getByRole('button', { name: 'Minimize portfolio' }).click();
  await expect(app(page, 'portfolio')).toBeHidden();
  await page.locator('#taskbar-app').click();
  await expect(app(page, 'portfolio')).toBeVisible();
  await page.getByRole('button', { name: 'Maximize portfolio' }).click();
  await expect.poll(() => box(app(page, 'portfolio'))).toEqual({ left: 0, top: 0, width: 1440, height: 860 });
  await page.getByRole('button', { name: 'Restore portfolio' }).click();
  await page.getByRole('button', { name: 'Close portfolio' }).click();
  await expect(app(page, 'portfolio')).toBeHidden();
  await expect(page.locator('#taskbar-app')).toBeHidden();
});

test('the start menu opens every app and closes with Escape', async ({ page }) => {
  await page.goto('/');
  const start = page.locator('#start-button');
  await start.click();
  await expect(page.locator('#start-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#start-menu')).toBeHidden();
  await expect(start).toBeFocused();
  for (const [button, name] of [['[data-desktop-open]', 'portfolio'], ['[data-browser-open="linkedin"]', 'browser'], ['[data-terminal-open]', 'terminal'], ['[data-game-open="mines"]', 'mines'], ['[data-settings-open]', 'settings']]) {
    await start.click();
    await page.locator(`#start-menu ${button}`).click();
    await expect(app(page, name)).toBeVisible();
  }
});

test('the terminal runs commands and can open the portfolio', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.querySelector('[data-terminal-open]').click());
  const input = page.locator('#terminal-input');
  await input.fill('credentials');
  await input.press('Enter');
  await expect(page.locator('#terminal-output')).toContainText('(eCDFP)');
  await input.fill('open contact');
  await input.press('Enter');
  await expect(page.locator('#contact-title')).toBeInViewport();
});

test('each game starts and responds to a first move', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'mines');
  await page.locator('#mine-40').click();
  await expect(page.locator('#mine-40')).toHaveClass(/revealed/);
  await openApp(page, 'solitaire');
  await page.locator('#sol-stock').click();
  await expect(page.locator('#solitaire-tally')).toHaveText(/1 moves/);
  await openApp(page, 'mahjongg');
  await page.locator('#mahjongg-app [data-action="hint"]').click();
  await expect(page.locator('.mahjong-tile.hinted')).toHaveCount(2);
});
