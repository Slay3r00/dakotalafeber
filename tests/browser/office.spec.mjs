import AxeBuilder from '@axe-core/playwright';
import { test, expect, app } from './helpers.mjs';

// A small window keeps the 3D drawing quick on machines without a graphics card.
test.use({ startAt: 'office', viewport: { width: 760, height: 560 } });
test.describe.configure({ timeout: 45_000 });

const office = page => page.locator('#office');
const place = (page, name) => page.locator(`[data-place-name="${name}"]`);
const act = page => page.locator('.office-act');
const patient = { timeout: 25_000 };
const enter = async page => {
  await page.goto('/');
  await expect(office(page)).toHaveClass(/is-ready/, patient);
};
const atDesktop = async page => {
  await expect(page.locator('html')).toHaveAttribute('data-place', 'desktop', patient);
  await expect(office(page)).toBeHidden();
  await expect(page.locator('#start-button')).toBeVisible();
};

test('he sits down, gets on the computer, and the desktop fills the window', async ({ page }) => {
  await enter(page);
  await expect(page.locator('#start-button')).toBeHidden();
  await place(page, 'computer').click();
  await expect(act(page)).toHaveText(/Use the computer/, patient);
  await expect(office(page)).toHaveAttribute('data-posture', 'chair');
  await expect(page.locator('#start-button')).toBeHidden();
  await act(page).click();
  await atDesktop(page);
  await expect(page.locator('.intro-primary')).toBeFocused();
  const size = await page.locator('.desktop-environment').boundingBox();
  expect(size).toEqual({ x: 0, y: 0, width: 760, height: 560 });
  await page.reload();
  await atDesktop(page);
});

test('the whole trip works from the keyboard, and leaving the desk returns to the chair', async ({ page }) => {
  await enter(page);
  await expect(place(page, 'computer')).toBeVisible();
  await place(page, 'computer').press('Enter');
  await expect(act(page)).toBeVisible(patient);
  await page.keyboard.press('e');
  await atDesktop(page);
  await page.locator('.tray-office').press('Enter');
  await expect(office(page)).toBeVisible();
  await expect(act(page)).toBeFocused(patient);
  await expect(act(page)).toHaveText(/Use the computer/);
  await page.keyboard.press('Tab');
  await expect(page.locator('.office-second')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(office(page)).toHaveAttribute('data-posture', 'up', patient);
  await page.keyboard.down('ArrowDown');
  await expect(office(page)).toHaveAttribute('data-near', '', patient);
  await page.keyboard.up('ArrowDown');
});

test('he sits on the couch, and walking off gets him up again', async ({ page }) => {
  await enter(page);
  await place(page, 'couch').click();
  await expect(office(page)).toHaveAttribute('data-posture', 'couch', patient);
  await expect(act(page)).toHaveText(/Stand up/);
  await expect(page.locator('#office [role="status"]')).toHaveText('Sitting on the couch.');
  await page.keyboard.down('ArrowRight');
  await expect(office(page)).toHaveAttribute('data-posture', 'up', patient);
  await page.keyboard.up('ArrowRight');
});

for (const [name, target, title] of [['credentials', '#credentials', '#credentials-title'], ['cases', '#work', '#work-title']]) {
  test(`the ${name} wall opens that part of the portfolio`, async ({ page }) => {
    await enter(page);
    await place(page, name).click();
    await expect(act(page)).toHaveText(/^Open/, patient);
    await act(page).click();
    await atDesktop(page);
    await expect(app(page, 'portfolio')).toBeVisible();
    await expect(page.locator(title)).toBeInViewport();
    expect(new URL(page.url()).hash).toBe(target);
  });
}

test('the desktop is one click away, and choices that skip the office never download it', async ({ page }) => {
  await enter(page);
  await page.locator('.office-skip').click();
  await atDesktop(page);

  const downloads = [];
  page.on('request', request => { if (/office-scene|three/.test(request.url())) downloads.push(request.url()); });
  await page.evaluate(() => sessionStorage.clear());
  await page.goto('about:blank');
  await page.goto('/#experience');
  await atDesktop(page);
  await expect(page.locator('#experience-title')).toBeInViewport();
  await page.evaluate(() => { sessionStorage.clear(); window.desktopPreferences.update({ office: false }); });
  await page.goto('about:blank');
  await page.goto('/');
  await atDesktop(page);
  expect(downloads).toEqual([]);
});

test('without 3D graphics the desktop opens and nothing leads to the office', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type.startsWith('webgl') ? null : original.call(this, type, ...rest); };
    const report = console.error;
    console.error = (...parts) => { if (!String(parts[0]).includes('WebGL')) report(...parts); };
  });
  await page.goto('/');
  await atDesktop(page);
  await expect(page.locator('.tray-office')).toBeHidden();
});

test('with reduced motion the office still leads to the desktop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page);
  await place(page, 'computer').click();
  await expect(act(page)).toHaveText(/Use the computer/, patient);
  await act(page).click();
  await atDesktop(page);
});

test('the office passes accessibility checks and fits small phones', async ({ page }) => {
  await enter(page);
  await place(page, 'computer').click();
  await expect(act(page)).toHaveText(/Use the computer/, patient);
  for (const [width, height] of [[760, 560], [390, 844], [320, 568], [740, 360]]) {
    await page.setViewportSize({ width, height });
    for (const button of await page.locator('#office button:visible').all()) {
      const { x, y, width: w, height: h } = await button.boundingBox();
      expect(x >= 0 && y >= 0 && x + w <= width && y + h <= height, `${await button.textContent()} at ${width}x${height}`).toBe(true);
      expect(h).toBeGreaterThanOrEqual(44);
    }
  }
  const { violations } = await new AxeBuilder({ page }).include('#office').options({ preload: false }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target).join(', ')}`)).toEqual([]);
});

for (const [width, height] of [[1280, 720], [390, 844]]) {
  test(`the office monitor shows the introduction as the desktop does at ${width}x${height}`, async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('dakota-office-visited', 'yes'));
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const bright = await page.evaluate(async () => {
      const { paintDesktop } = await import('./office-screen.mjs');
      const canvas = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
      paintDesktop(canvas);
      const scale = Math.min(canvas.width / innerWidth, canvas.height / innerHeight);
      return ['#desktop-name', '.intro-role', '.intro-line'].map(selector => {
        const { left, top, width: w, height: h } = document.querySelector(selector).getBoundingClientRect();
        const { data } = canvas.getContext('2d').getImageData((canvas.width - innerWidth * scale) / 2 + left * scale, (canvas.height - innerHeight * scale) / 2 + top * scale, w * scale, h * scale);
        let count = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] > 170) count++;
        return count;
      });
    });
    for (const count of bright) expect(count).toBeGreaterThan(60);
  });
}
