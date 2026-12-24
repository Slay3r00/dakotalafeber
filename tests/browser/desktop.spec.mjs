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
