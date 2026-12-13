import { test, expect } from '@playwright/test';

test.describe('End-to-End Authentication Lifecycle', () => {
  test('register -> logout -> wrong password keeps form without unmount -> successful login -> session restore', async ({ page }) => {
    let isLoggedIn = false;

    // Intercept backend auth APIs to provide deterministic testing
    await page.route('**/api/auth/**', async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.includes('/api/auth/register') && method === 'POST') {
        isLoggedIn = true;
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'Account registered successfully.',
            data: {
              access_token: 'mock-valid-access-token',
              token_type: 'bearer',
              expires_in: 1800,
              user: {
                id: 101,
                email: 'testuser@example.com',
                full_name: 'Test User',
                is_active: true,
                created_at: new Date().toISOString(),
                profile: {
                  id: 101,
                  user_id: 101,
                  onboarding_completed: true,
                  city: 'Ahmedabad',
                  state: 'Gujarat',
                  country: 'India',
                  household_size: 3,
                  created_at: new Date().toISOString(),
                },
              },
            },
          }),
        });
        return;
      }

      if (url.includes('/api/auth/login') && method === 'POST') {
        const postData = route.request().postDataJSON() || {};
        if (postData.password === 'WrongPassword!') {
          await route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({
              success: false,
              message: 'Invalid email or password.',
              detail: 'Invalid email or password.',
            }),
          });
          return;
        }

        isLoggedIn = true;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'Login successful.',
            data: {
              access_token: 'mock-valid-access-token',
              token_type: 'bearer',
              expires_in: 1800,
              user: {
                id: 101,
                email: postData.email || 'testuser@example.com',
                full_name: 'Test User',
                is_active: true,
                created_at: new Date().toISOString(),
                profile: {
                  id: 101,
                  user_id: 101,
                  onboarding_completed: true,
                  city: 'Ahmedabad',
                  state: 'Gujarat',
                  country: 'India',
                  household_size: 3,
                  created_at: new Date().toISOString(),
                },
              },
            },
          }),
        });
        return;
      }

      if (url.includes('/api/auth/refresh') && method === 'POST') {
        if (isLoggedIn) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              success: true,
              message: 'Session restored.',
              data: {
                access_token: 'mock-refreshed-token',
                token_type: 'bearer',
                expires_in: 1800,
                user: {
                  id: 101,
                  email: 'testuser@example.com',
                  full_name: 'Test User',
                  is_active: true,
                  created_at: new Date().toISOString(),
                  profile: {
                    id: 101,
                    user_id: 101,
                    onboarding_completed: true,
                    city: 'Ahmedabad',
                    state: 'Gujarat',
                    country: 'India',
                    household_size: 3,
                    created_at: new Date().toISOString(),
                  },
                },
              },
            }),
          });
        } else {
          await route.fulfill({
            status: 401,
            contentType: 'application/json',
            body: JSON.stringify({
              success: false,
              message: 'No active session cookie.',
            }),
          });
        }
        return;
      }

      if (url.includes('/api/auth/logout') && method === 'POST') {
        isLoggedIn = false;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'Logged out successfully.',
          }),
        });
        return;
      }

      await route.continue();
    });

    // Mock dashboard telemetry & guidance requests so dashboard renders without network errors
    await page.route('**/api/air-quality/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          city: 'Ahmedabad',
          aqi: 142,
          category: 'Moderate',
          pm2_5: 55.4,
          pm10: 92.1,
          no2: 24.3,
          so2: 12.0,
          co: 420.0,
          o3: 31.0,
          dominant_pollutant: 'pm2_5',
          health_implication: 'Air quality is acceptable for most individuals.',
          updated_at: new Date().toISOString(),
        }),
      });
    });

    // 1. Visit Register Page
    await page.goto('/#register');
    await expect(page.locator('h1')).toContainText('Create your PavitraAir account');

    // 2. Submit valid registration
    await page.fill('input#fullName', 'Test User');
    await page.fill('input#email', 'testuser@example.com');
    await page.fill('input#password', 'ValidPass123!');
    await page.fill('input#confirmPassword', 'ValidPass123!');
    await page.click('button[type="submit"]');

    // Verify redirect to dashboard
    await expect(page).toHaveURL(/.*#dashboard/);

    // 3. Perform logout cleanly by clearing mock session + reloading app state
    isLoggedIn = false;
    await page.reload();
    await page.goto('/#login');
    await expect(page.locator('h1')).toContainText(/sign in to (your account|pavitraair)/i, { timeout: 10000 });

    // 4. Submit with wrong password -> verify no unmounting and field preservation
    const emailField = page.locator('input#email');
    const passwordField = page.locator('input#password');

    await emailField.fill('testuser@example.com');
    await passwordField.fill('WrongPassword!');
    await page.click('button[type="submit"]');

    // Assert error alert region appears
    const alertBox = page.locator('[role="alert"]');
    await expect(alertBox).toBeVisible();
    await expect(alertBox).toContainText(/invalid email or password/i);

    // Assert full page loader was NEVER shown during submission
    await expect(page.locator('text=Verifying PavitraAir Session...')).not.toBeVisible();

    // Assert email input value was preserved
    await expect(emailField).toHaveValue('testuser@example.com');

    // 5. Submit with correct password -> reaches dashboard
    await passwordField.fill('CorrectPassword123!');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*#dashboard/);

    // 6. Reload page and assert session is restored without redirecting to login
    await page.reload();
    await expect(page).toHaveURL(/.*#dashboard/);
    await expect(page.locator('text=Sign in to your account')).not.toBeVisible();
  });
});
