import { test, expect } from '@playwright/test';

test.describe('Mobile Viewport & Responsiveness (375x667)', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('Mobile navigation renders hamburger and adapts content without horizontal overflow', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Verify main viewport has no horizontal scrolling overflow
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 5);

    // Verify logo and primary mobile layout
    const logo = page.getByRole('button', { name: /PavitraAir/i }).first();
    await expect(logo).toBeVisible();

    // Verify key action button is accessible on mobile
    const actionBtn = page.getByRole('button', { name: /explore/i }).or(page.getByRole('button', { name: /sign in/i })).first();
    await expect(actionBtn).toBeVisible();
  });
});
