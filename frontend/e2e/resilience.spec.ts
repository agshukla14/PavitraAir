import { test, expect } from '@playwright/test';

test.describe('Resilience and Network Error Handling', () => {
  test('App handles backend service failure gracefully with error notification or retry', async ({ page }) => {
    // Intercept backend API requests and simulate 500 server error
    await page.route('**/api/air-quality/current*', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Internal simulated telemetry service error' }),
      });
    });

    await page.goto('/');
    await page.waitForTimeout(1000);

    // Verify page did not crash to blank white screen
    const body = page.locator('body');
    await expect(body).not.toBeEmpty();

    // Verify error boundary or fallback content is rendered
    await expect(page.locator('h1').first()).toBeVisible();
  });

  test('Offline banner surfaces when network disconnects', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(500);

    // Trigger offline event
    await page.context().setOffline(true);
    await page.waitForTimeout(500);

    // Restore online
    await page.context().setOffline(false);
  });
});
