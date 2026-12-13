import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('WCAG 2.1 AA & Best-Practice Full-Page Accessibility Audit (Axe Core)', () => {
  test('Landing page has 0 accessibility violations across WCAG 2.1 AA and Best Practices', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('#main-content')).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('Login view has 0 accessibility violations across WCAG 2.1 AA and Best Practices', async ({ page }) => {
    await page.goto('/#login');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByRole('heading', { name: /sign in to your account|welcome back/i })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('Register view has 0 accessibility violations across WCAG 2.1 AA and Best Practices', async ({ page }) => {
    await page.goto('/#register');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByRole('heading', { name: /create your (pavitraair )?account/i })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('Onboarding view has 0 accessibility violations across WCAG 2.1 AA and Best Practices', async ({ page }) => {
    await page.goto('/#onboarding');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('#main-content')).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('Dashboard view has 0 accessibility violations across WCAG 2.1 AA and Best Practices', async ({ page }) => {
    await page.goto('/#dashboard');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('#main-content')).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'])
      .analyze();

    expect(results.violations).toEqual([]);
  });
});
