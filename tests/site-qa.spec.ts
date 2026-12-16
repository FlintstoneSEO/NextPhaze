import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const routes = [
  '/',
  '/training/',
  '/training/one-on-one/',
  '/training/group/',
  '/training/speed-agility/',
  '/training/wide-receiver/',
  '/coach-carrington/',
  '/book-training/',
  '/privacy/'
];

for (const route of routes) {
  test(`${route} has one H1, no overflow, and no serious axe violations`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const response = await page.goto(route, { waitUntil: 'networkidle' });
    expect(response?.ok()).toBeTruthy();
    await expect(page.locator('h1')).toHaveCount(1);

    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);

    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact ?? ''));
    expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
  });
}

test('mobile navigation opens, exposes links, and closes', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const menuButton = page.locator('[data-menu-button]');
  await menuButton.focus();
  await page.keyboard.press('Enter');
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible();
  const heights = await page.locator('.site-nav a').evaluateAll(links => links.map(link => link.getBoundingClientRect().height));
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  await expect(page.getByRole('link', { name: 'Book Training' }).first()).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(menuButton).toBeFocused();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  for (const anchor of ['pricing', 'service-area']) {
    await menuButton.click();
    await page.locator('nav a[href="/#' + anchor + '"]').click();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    await expect(page).toHaveURL(new RegExp('#' + anchor + '$'));
  }
});

test('booking action and instructions fit with enlarged text', async ({ page }) => {
  await page.goto('/book-training/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const action = page.locator('.booking-action a');
    await expect(action).toBeVisible();
    expect(await action.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('service and coach headlines keep words intact and service topics fill both columns', async ({ page }) => {
  for (const route of routes.filter(path => path.startsWith('/training/') && path !== '/training/').concat('/coach-carrington/')) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 375, 390, 801, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const split = await page.locator('h1').evaluate(heading => {
        const text = heading.firstChild!;
        const range = document.createRange();
        return Array.from((text.textContent ?? '').matchAll(/[a-z]+/gi)).filter(match => {
          range.setStart(text, match.index);
          range.setEnd(text, match.index + match[0].length);
          return range.getClientRects().length > 1;
        }).map(match => match[0]);
      });
      expect(split, route + ' at ' + width).toEqual([]);
      if (width >= 1024 && route.startsWith('/training/')) {
        const rows = await page.locator('.topic-item').evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
        expect(rows).toHaveLength(4);
        expect(rows[0]).toBe(rows[1]);
        expect(rows[2]).toBe(rows[3]);
      }
    }
  }
});

test('booking links open the connected Square scheduler', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Book Training' }).first()).toHaveAttribute('href', 'https://squareup.com/appointments/book/L37PZ2ZJNK5ET');
  await expect(page.getByRole('link', { name: 'Book Training' }).first()).toHaveAttribute('target', '_blank');

  await page.goto('/book-training/');
  await expect(page.getByRole('heading', { level: 1, name: 'Train in Nashville' })).toBeVisible();
  await expect(page.getByText('Online booking is available')).toBeVisible();
  await expect(page.getByRole('link', { name: /View Availability & Book/ })).toHaveCount(1);
  await expect(page.getByRole('link', { name: /View Availability & Book/ }).first()).toHaveAttribute('href', 'https://squareup.com/appointments/book/L37PZ2ZJNK5ET');
  await expect(page.getByRole('link', { name: 'Contact Coach Carrington' })).toHaveAttribute('href', 'mailto:carrington.j.Thompson15@gmail.com');
  await expect(page.getByText(/Square/i)).toHaveCount(0);
});

test('public pages use provider-neutral booking language', async ({ page }) => {
  for (const route of routes) {
    await page.goto(route, { waitUntil: 'networkidle' });
    await expect(page.locator('body')).not.toContainText(/Square/i);
  }
});

test('training-focus selection expands the matching item and background', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const focus = page.locator('[data-training-focus]');
  const triggers = focus.getByRole('button');
  await expect(triggers).toHaveCount(3);
  await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');

  await triggers.nth(1).click();
  await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'false');
  await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
  await expect(focus.locator('.focus-background').nth(1)).toHaveClass(/is-active/);
  await expect(focus.getByRole('link', { name: 'View Wide Receiver Skills' })).toHaveAttribute('href', '/training/wide-receiver/');
});

test('training-focus mobile content does not overlap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const activeItem = page.locator('[data-focus-item].is-active');
  const triggerBox = await activeItem.locator('.focus-trigger').boundingBox();
  const detailBox = await activeItem.locator('.focus-detail').boundingBox();

  expect(triggerBox).not.toBeNull();
  expect(detailBox).not.toBeNull();
  expect(detailBox!.y).toBeGreaterThanOrEqual(triggerBox!.y + triggerBox!.height - 1);
  await expect(activeItem.locator('.focus-link')).toBeVisible();
});

test('group training hero copy stays clear of the media on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/training/group/', { waitUntil: 'networkidle' });

  const headingBox = await page.getByRole('heading', { level: 1 }).boundingBox();
  const mediaBox = await page.locator('.service-hero-media').boundingBox();

  expect(headingBox).not.toBeNull();
  expect(mediaBox).not.toBeNull();
  expect(headingBox!.x + headingBox!.width).toBeLessThanOrEqual(mediaBox!.x);
  await expect(page.locator('.service-hero .lede')).toBeVisible();
  await expect(page.locator('.service-hero .hero-actions')).toBeVisible();
  await page.screenshot({ path: 'artifacts/screenshots/group-training-1440.png', fullPage: true });
});

test('training sequence and format cards render without the old static-box offset', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/training/', { waitUntil: 'networkidle' });

  await expect(page.locator('.route-diagram')).toHaveAttribute('aria-label', 'Training sequence');
  await expect(page.locator('.route-diagram li')).toHaveCount(3);
  await expect(page.locator('.route-number')).toHaveText(['01', '02', '03']);
  await page.waitForTimeout(1100);

  const cards = page.locator('.format-grid article');
  const firstCard = await cards.nth(0).boundingBox();
  const secondCard = await cards.nth(1).boundingBox();
  expect(firstCard).not.toBeNull();
  expect(secondCard).not.toBeNull();
  expect(secondCard!.y).toBe(firstCard!.y);
  await page.screenshot({ path: 'artifacts/screenshots/training-1440.png', fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'networkidle' });
  await page.screenshot({ path: 'artifacts/screenshots/training-390.png', fullPage: true });
});

test('service-area disclaimer is not displayed and footer email remains intact', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/', { waitUntil: 'networkidle' });

  await expect(page.getByText('No unverified storefront or fixed facility is claimed.')).toHaveCount(0);
  const email = page.locator('.footer-contact a[href^="mailto:"]');
  await expect(email).toHaveText('carrington.j.Thompson15@gmail.com');
  const lineCount = await email.evaluate((element) => Math.round(element.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(element).lineHeight)));
  expect(lineCount).toBe(1);
});

test('training sequence reflows across the required viewport set', async ({ page }) => {
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
    await page.goto('/training/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1100);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${width}px viewport overflow`).toBeLessThanOrEqual(0);
    await expect(page.locator('.route-diagram li')).toHaveCount(3);
    await expect(page.locator('.route-diagram li').nth(2)).toBeVisible();
  }
});

for (const width of [320, 375, 390, 768, 1024, 1440]) {
  test(`homepage screenshot and reflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `artifacts/screenshots/home-${width}.png`, fullPage: true });
  });
}

test('dark theme preserves homepage contrast and layout', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact ?? ''));
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
  await page.screenshot({ path: 'artifacts/screenshots/home-390-dark.png', fullPage: true });
});

for (const route of ['/coach-carrington/', '/book-training/']) {
  test(`${route} key route screenshots`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(route, { waitUntil: 'networkidle' });
    const name = route.split('/').filter(Boolean).join('-');
    await page.screenshot({ path: `artifacts/screenshots/${name}-1440.png`, fullPage: true });
  });
}

test('coach statistics remain readable over the career image across viewports', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.goto('/coach-carrington/', { waitUntil: 'networkidle' });

    const stats = page.locator('.career-stats');
    const story = page.locator('.career-story');
    const image = stats.locator('.career-stats-background');
    const statsBox = await stats.boundingBox();
    const storyBox = await story.boundingBox();

    expect(statsBox).not.toBeNull();
    expect(storyBox).not.toBeNull();
    expect(storyBox!.y).toBeGreaterThanOrEqual(statsBox!.y + statsBox!.height - 1);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete)).toBe(true);
    expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    await expect(stats.getByRole('heading', { level: 2 })).toBeVisible();
    await expect(stats.locator('.stat-grid > div')).toHaveCount(3);
    const professionalImages = page.locator('.professional-team img');
    await professionalImages.last().scrollIntoViewIfNeeded();
    for (let index = 0; index < await professionalImages.count(); index += 1) {
      await expect.poll(() => professionalImages.nth(index).evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `artifacts/screenshots/coach-carrington-${width}.png`, fullPage: true });
  }
});

test('coach professional totals and team history render across viewports', async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 });
    await page.goto('/coach-carrington/', { waitUntil: 'networkidle' });

    const career = page.locator('.professional-career');
    await expect(career.getByRole('heading', { level: 2, name: 'Professional production across Iowa, Tucson, and Nashville.' })).toBeVisible();
    await expect(career.locator('.professional-stat-grid > div')).toHaveCount(3);
    await expect(career.locator('.professional-team-grid > li')).toHaveCount(3);
    await expect(career.getByText('Iowa Barnstormers')).toBeVisible();
    await expect(career.getByText('Tucson Sugar Skulls')).toBeVisible();
    await expect(career.getByText('Nashville Kats')).toBeVisible();
    await expect(career.locator('.professional-team-state')).toHaveText(['Iowa', 'Arizona', 'Tennessee']);
    await expect(career).not.toContainText(/2021|2022|2023|2024/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});

test('professional team panel expands with State Line motion on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/coach-carrington/', { waitUntil: 'networkidle' });

  const panel = page.locator('.professional-team-grid > li').nth(1);
  await panel.scrollIntoViewIfNeeded();
  const initialWidth = (await panel.boundingBox())?.width ?? 0;
  await panel.hover();
  await page.waitForTimeout(650);
  const expandedWidth = (await panel.boundingBox())?.width ?? 0;

  expect(expandedWidth).toBeGreaterThan(initialWidth);
});
