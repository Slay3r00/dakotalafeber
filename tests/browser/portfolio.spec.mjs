import { test, expect, openApp, scrollTop, offline } from './helpers.mjs';

test('the footer link and the logo both return to the very top', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'portfolio');
  for (const selector of ['.footer-links a[href="#top"]', '.wordmark']) {
    await page.evaluate(() => document.querySelector('.portfolio-window-body').scrollTo({ top: 4000, behavior: 'instant' }));
    expect(await scrollTop(page)).toBeGreaterThan(3000);
    await page.locator(selector).dispatchEvent('click');
    await expect.poll(() => scrollTop(page)).toBe(0);
  }
});

for (const [width, height] of [[1440, 900], [1280, 720], [1920, 1080]]) {
  test(`the main buttons are visible as soon as the portfolio opens at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await openApp(page, 'portfolio');
    for (const button of await page.locator('.hero-actions a').all()) await expect(button).toBeInViewport({ ratio: 1 });
  });
}

test('section links scroll to their section and mark it in the navigation', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'portfolio');
  await page.locator('.desktop-nav a[href="#credentials"]').click();
  await expect(page.locator('#credentials-title')).toBeInViewport();
  await expect(page.locator('.desktop-nav a[href="#credentials"]')).toHaveAttribute('aria-current', 'location');
});

test('a direct link to a section opens the portfolio there', async ({ page }) => {
  await page.goto('/#experience');
  await expect(page.locator('#portfolio-app')).toBeVisible();
  await expect(page.locator('#experience-title')).toBeInViewport();
});

test('project filters and search work together', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'portfolio');
  await page.locator('[data-filter="original"]').click();
  await page.locator('#repo-search').fill('pixel');
  await expect(page.locator('.repo-card:visible h3')).toHaveText(['PixelForensics']);
  await page.locator('#repo-search').fill('nothing matches this');
  await expect(page.locator('#repo-empty')).toBeVisible();
});

test('saved project data is used when GitHub refuses the request', async ({ browser }) => {
  const page = await browser.newPage();
  await offline(page, { github: false });
  await page.goto('/');
  await openApp(page, 'portfolio');
  await expect(page.locator('#api-status')).toHaveText(/CACHED/);
  expect(await page.locator('.repo-card').count()).toBeGreaterThan(3);
  await page.close();
});

test('credentials filter by category and open their record', async ({ page }) => {
  await page.goto('/');
  await openApp(page, 'portfolio');
  await page.locator('.credential-filters [data-category="forensics"]').click();
  await expect(page.locator('.credential-card:visible')).toHaveCount(1);
  await page.locator('.credential-card:visible').click();
  await expect(page.locator('#credential-modal')).toBeVisible();
  await expect(page.locator('#modal-title')).toHaveText(/Certified Digital Forensics Professional/);
  await expect(page.locator('#modal-credential')).toHaveAttribute('href', /^https:\/\/certs\.ine\.com\//);
  await page.keyboard.press('Escape');
  await expect(page.locator('#credential-modal')).toBeHidden();
});

test('without JavaScript the whole portfolio is still readable', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await offline(page);
  await page.goto('/');
  for (const selector of ['#hero-title', '#experience-title', '#credentials-title', '#contact-title']) await expect(page.locator(selector)).toBeVisible();
  await expect(page.locator('.timeline-row').first()).toHaveCSS('opacity', '1');
  await expect(page.locator('.desktop-icon').first()).toBeHidden();
  await context.close();
});
