import { test, expect } from '@playwright/test';

test.describe('End-to-End User Journey (Deterministic & Full Sequential Flow)', () => {
  test('Complete citizen journey: register -> onboarding -> dashboard -> planner persistence -> indoor -> simulator -> impact -> community cap -> logout', async ({
    page,
  }) => {
    test.setTimeout(120000);

    const navigateTab = async (name: RegExp) => {
      const isMobile = page.viewportSize() && page.viewportSize()!.width < 1024;
      if (isMobile) {
        const menuBtn = page.getByRole('button', { name: /open navigation menu/i });
        await menuBtn.scrollIntoViewIfNeeded();
        await menuBtn.click();
        await page.waitForTimeout(300);
      }
      const targetBtn = page.getByRole('button', { name }).first();
      await targetBtn.click();
      if (isMobile) {
        await page.waitForTimeout(300);
      }
    };

    // In-memory test state across mocked endpoints
    let currentUser: any = null;
    let onboardingDone = false;
    let plannerItemCompleted = false;
    let communityEnrolled = false;
    let communityLogCount = 0;
    const impactLogs: any[] = [];

    // Statefully mock backend APIs for deterministic, resilient execution
    await page.route('**/api/**', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname;
      const method = request.method();

      // Do not intercept Vite ESM source modules under /src/api/*
      if (!path.startsWith('/api/')) {
        return route.continue();
      }

      // Health check
      if (path.includes('/api/health')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'PavitraAir API operational',
            data: { status: 'healthy', database: 'connected', version: '1.0.0' },
          }),
        });
      }

      // Air quality current
      if (path.includes('/api/air-quality/current')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'Air quality telemetry retrieved',
            data: {
              location: 'New Delhi',
              latitude: 28.6139,
              longitude: 77.209,
              aqi: 285,
              category: 'Very Unhealthy',
              pm25: 165.4,
              pm10: 245.0,
              aqi_standard: 'US AQI (EPA Breakpoints)',
              category_meta: { alert: 'Avoid prolonged outdoor exertion.' },
            },
          }),
        });
      }

      // Weather current
      if (path.includes('/api/weather/current')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              temperature: 24.5,
              humidity: 62,
              wind_speed: 7.2,
              wind_direction: 310,
              weather_description: 'Hazy Smog',
            },
          }),
        });
      }

      // Recommendations status & personalized
      if (path.includes('/api/recommendations/status')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              provider: 'google_gemini',
              model: 'gemini-3.6-flash',
              is_configured: true,
              fallback_available: true,
              features: ['Personalized Lifestyle Profiling', 'Deterministic Rule-Based Fallback'],
            },
          }),
        });
      }

      if (path.includes('/api/recommendations/personalized')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              summary: 'Severe particulate levels warrant HEPA indoor sanctuary mode and N95 masks.',
              overall_status: 'unhealthy',
              generation_source: 'gemini',
              recommendations: [
                {
                  id: 'rec_1',
                  title: 'Deploy N95 During Commute',
                  description: 'Ambient PM2.5 requires certified tight-fitting particulate protection.',
                  category: 'outdoor_safety',
                  priority: 'high',
                  action: 'Wear certified N95/FFP2 respirator.',
                  reason: 'High atmospheric particulate concentration.',
                  personalization: 'Calibrated to your daily urban commute routine.',
                  environmental_context: 'US AQI 285',
                  difficulty: 'easy',
                  expected_benefit: 'Reduces inhaled fine particles by >95%.',
                },
              ],
              data_context: {
                location: 'New Delhi',
                aqi: 285,
                category: 'Very Unhealthy',
                pm25: 165.4,
                aqi_standard: 'US AQI (EPA Breakpoints)',
                generated_at: new Date().toISOString(),
              },
            },
          }),
        });
      }

      // Auth register
      if (path.endsWith('/api/auth/register') && method === 'POST') {
        const postData = JSON.parse(request.postData() || '{}');
        currentUser = {
          id: 101,
          email: postData.email,
          full_name: postData.full_name,
          role: 'citizen',
          onboarding_completed: false,
          profile: null,
          household: null,
          lifestyle: null,
        };
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          headers: {
            'Set-Cookie': 'pavitraair_csrf=test_csrf_token; Path=/;',
          },
          body: JSON.stringify({
            success: true,
            message: 'User registered successfully',
            data: {
              access_token: 'fake_e2e_jwt_token',
              token_type: 'bearer',
              expires_in: 1800,
              user: currentUser,
            },
          }),
        });
      }

      // Auth me
      if (path.endsWith('/api/auth/me') && method === 'GET') {
        if (!currentUser) {
          return route.fulfill({ status: 401, body: JSON.stringify({ detail: 'Unauthenticated' }) });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: currentUser }),
        });
      }

      // Auth refresh
      if (path.endsWith('/api/auth/refresh') && method === 'POST') {
        if (!currentUser) {
          return route.fulfill({ status: 401, body: JSON.stringify({ detail: 'Unauthenticated' }) });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: { access_token: 'refreshed_fake_jwt', token_type: 'bearer', expires_in: 1800, user: currentUser },
          }),
        });
      }

      // Auth logout
      if (path.endsWith('/api/auth/logout') && method === 'POST') {
        currentUser = null;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, message: 'Logged out successfully' }),
        });
      }

      // Onboarding complete
      if (path.includes('/api/users/onboarding') && method === 'POST') {
        onboardingDone = true;
        if (currentUser) {
          currentUser.onboarding_completed = true;
          currentUser.profile = { city: 'New Delhi', latitude: 28.6139, longitude: 77.209, onboarding_completed: true };
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'Onboarding completed successfully',
            data: currentUser,
          }),
        });
      }

      // Daily Planner today
      if (path.includes('/api/planner/today')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              id: 501,
              user_id: 101,
              plan_date: new Date().toISOString().split('T')[0],
              summary: 'High diurnal morning peak. Shift cardio exercise indoors.',
              overall_status: 'unhealthy',
              completion_percentage: plannerItemCompleted ? 100 : 0,
              total_items: 1,
              completed_items: plannerItemCompleted ? 1 : 0,
              items: [
                {
                  id: 901,
                  time_slot: 'morning',
                  slot: 'morning',
                  title: 'Shift Morning Jog Indoors',
                  description: 'Morning temperature inversion traps toxic particulates near ground level.',
                  category: 'exercise_schedule',
                  priority: 'high',
                  is_completed: plannerItemCompleted,
                  optimal_time_window: '06:00 - 08:30 AM',
                },
              ],
            },
          }),
        });
      }

      // Daily Planner toggle
      if (path.includes('/api/planner/items/')) {
        plannerItemCompleted = !plannerItemCompleted;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              id: 501,
              user_id: 101,
              plan_date: new Date().toISOString().split('T')[0],
              summary: 'High diurnal morning peak. Shift cardio exercise indoors.',
              overall_status: 'unhealthy',
              completion_percentage: plannerItemCompleted ? 100 : 0,
              total_items: 1,
              completed_items: plannerItemCompleted ? 1 : 0,
              items: [
                {
                  id: 901,
                  time_slot: 'morning',
                  slot: 'morning',
                  title: 'Shift Morning Jog Indoors',
                  description: 'Morning temperature inversion traps toxic particulates near ground level.',
                  category: 'exercise_schedule',
                  priority: 'high',
                  is_completed: plannerItemCompleted,
                  optimal_time_window: '06:00 - 08:30 AM',
                },
              ],
            },
          }),
        });
      }

      // Indoor guidance
      if (path.includes('/api/indoor/guidance')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              id: 601,
              ventilation_status: 'sealed',
              ventilation_summary: 'Keep external windows sealed; outdoor AQI exceeds 250.',
              purifier_strategy: 'Run HEPA purifiers continuously on medium/high speed.',
              environmental_context: { aqi: 285, pm25: 165.4 },
              items: [
                {
                  id: 1101,
                  zone: 'living_area',
                  title: 'Seal Living Room Balcony Doors',
                  description: 'Prevent ingress of winter morning inversion smog.',
                  action_type: 'source_control',
                  is_completed: false,
                  priority: 'high',
                },
              ],
            },
          }),
        });
      }

      // Simulator defaults & run
      if (path.includes('/api/simulator/defaults')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              baseline_mode: 'petrol_car',
              one_way_distance_km: 15.0,
              working_days_per_week: 5,
              wfh_days_per_week: 1,
              peak_traffic_avoidance: false,
              presets: [],
            },
          }),
        });
      }

      if (path.includes('/api/simulator/run') && method === 'POST') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              scenario_inputs: {
                baseline_mode: 'petrol_car',
                target_mode: 'metro_rail',
                one_way_distance_km: 15.0,
                working_days_per_week: 5,
                wfh_days_per_week: 1,
                peak_traffic_avoidance: false,
              },
              baseline_display_name: 'Petrol Car',
              target_display_name: 'Delhi Metro Rail',
              in_office_days_per_week: 4,
              baseline_weekly_km: 150,
              simulated_weekly_km: 120,
              carbon: {
                baseline_monthly_co2_kg: 102.0,
                simulated_monthly_co2_kg: 48.0,
                baseline_annual_co2_kg: 1224.0,
                simulated_annual_co2_kg: 576.0,
                weekly_co2_saved_kg: 13.5,
                annual_co2_saved_kg: 648.0,
                percentage_co2_reduction: 52.9,
                tree_seedlings_equivalent: 10.8,
              },
              cost: {
                baseline_cost_per_km_inr: 8.5,
                target_cost_per_km_inr: 2.2,
                baseline_monthly_cost_inr: 4500,
                simulated_monthly_cost_inr: 1800,
                baseline_annual_cost_inr: 54000,
                simulated_annual_cost_inr: 21600,
                monthly_cost_savings_inr: 2700,
                annual_cost_savings_inr: 32400,
                percentage_cost_reduction: 60.0,
                cost_disclaimer: 'Based on prevailing Delhi fuel and metro fare structures.',
              },
              exposure: {
                exposure_level: 'low',
                exposure_badge: 'High Reduction',
                exposure_title: 'Significantly Reduced Smog Exposure',
                exposure_warning: 'Air-conditioned metro reduces direct roadside PM2.5 inhalation.',
                health_recommendation: 'Wear N95 during last-mile walking segments.',
                peak_traffic_benefit: 'Avoids ~45 minutes of roadside vehicle exhaust daily.',
                current_city_aqi: 285,
                current_city_pm25: 165.4,
                current_aqi_category: 'Poor',
                inhalation_factor_comparison: 'In-cabin metro PM2.5 is ~60% lower than roadside auto/bike.',
              },
              assumptions: [
                { parameter: 'Petrol Emission Factor', value: '170', unit: 'g CO2/km', basis: 'India CEA 2024' },
                { parameter: 'Metro Emission Factor', value: '35', unit: 'g CO2/km', basis: 'DMRC Carbon Footprint Report' },
              ],
              methodology_notes: 'Calculated using IPCC Tier 1 mobility emission models.',
              transition_advice: 'Begin with 2 metro transit days per week before scaling to full weekdays.',
              generation_source: 'rule_based_fallback',
            },
          }),
        });
      }

      // Impact summary & log
      if (path.includes('/api/impact/summary')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              baseline: {
                baseline_mode: 'petrol_car',
                baseline_display_name: 'Petrol Car',
                one_way_km: 15.0,
                weekly_km: 150.0,
                weekly_co2_kg: 25.5,
                monthly_co2_kg: 102.0,
                annual_co2_kg: 1224.0,
              },
              mode_comparisons: [],
              total_co2_saved_kg: impactLogs.reduce((acc, l) => acc + l.co2_saved_kg, 0),
              total_distance_km: impactLogs.reduce((acc, l) => acc + l.distance_km, 0),
              total_actions_logged: impactLogs.length,
              tree_seedlings_equivalent: 1.2,
              recent_logs: impactLogs,
              methodology_disclosure: 'Empirical CEA/IPCC emission factors applied.',
              scientific_distinction_note: 'Differentiates personal avoidance from systemic emission reduction.',
            },
          }),
        });
      }

      if (path.includes('/api/impact/log') && method === 'POST') {
        const post = JSON.parse(request.postData() || '{}');
        const newLog = {
          id: 700 + impactLogs.length,
          user_id: 101,
          action_type: post.action_type || 'transit_switch',
          title: post.title || 'Switched commute to Metro Rail',
          baseline_mode: post.baseline_mode || 'petrol_car',
          switched_mode: post.switched_mode || 'metro_rail',
          description: post.note || 'Avoided solo petrol car drive.',
          distance_km: post.distance_km || 15.0,
          co2_saved_kg: 2.32,
          created_at: new Date().toISOString(),
        };
        impactLogs.push(newLog);
        return route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'Trip impact logged successfully',
            data: newLog,
          }),
        });
      }

      // Community overview & challenges
      if (path.includes('/api/community/overview')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              collective_impact: {
                total_members: 1280,
                active_enrollments: communityEnrolled ? 413 : 412,
                total_completed_challenges: 412,
                total_co2_saved_kg: 8420.5,
                tree_seedlings_equivalent: 140.3,
                impact_disclaimer: 'Aggregated community emissions savings.',
              },
              challenges: [
                {
                  id: 1,
                  slug: 'clean-metro-commuter-sprint',
                  title: 'Clean Metro Commuter Sprint',
                  description: 'Commit to riding the metro rail 5 times this week.',
                  category: 'transport',
                  target_value: 5.0,
                  unit: 'trips',
                  co2_impact_per_unit_kg: 2.3,
                  total_co2_potential_kg: 11.5,
                  duration_days: 7,
                  difficulty: 'easy',
                  participant_count: communityEnrolled ? 43 : 42,
                  is_active: true,
                  user_participation: communityEnrolled
                    ? {
                        challenge_id: 1,
                        progress_value: communityLogCount * 1.0,
                        target_value: 5.0,
                        progress_percentage: (communityLogCount / 5.0) * 100,
                        is_completed: false,
                        co2_saved_kg: communityLogCount * 2.3,
                        unit: 'trips',
                      }
                    : null,
                },
              ],
              leaderboard: [
                { rank: 1, user_id: 201, display_name: 'Citizen K. D.', total_co2_saved_kg: 48.2, completed_challenges: 4, active_challenges: 1, is_current_user: false },
                { rank: 2, user_id: 101, display_name: 'Aarav S. (You)', total_co2_saved_kg: 12.5, completed_challenges: 1, active_challenges: 1, is_current_user: true },
              ],
              current_user_rank: 2,
              privacy_assurance: 'Household details, emails, and exact coordinates are never exposed publicly.',
            },
          }),
        });
      }

      if (path.includes('/api/community/challenges/1/join') && method === 'POST') {
        communityEnrolled = true;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'Joined challenge Clean Metro Commuter Sprint successfully!',
            data: {
              id: 1,
              title: 'Clean Metro Commuter Sprint',
              slug: 'clean-metro-commuter-sprint',
              unit: 'trips',
              target_value: 5,
              total_co2_potential_kg: 11.5,
              duration_days: 7,
              difficulty: 'easy',
              category: 'transport',
              participant_count: 43,
              is_active: true,
              user_participation: {
                challenge_id: 1,
                progress_value: 0.0,
                target_value: 5.0,
                progress_percentage: 0,
                is_completed: false,
                co2_saved_kg: 0,
                unit: 'trips',
              },
            },
          }),
        });
      }

      if (path.includes('/api/community/challenges/1/progress') && method === 'POST') {
        if (communityLogCount >= 3) {
          return route.fulfill({
            status: 429,
            contentType: 'application/json',
            body: JSON.stringify({
              detail: 'Daily log limit reached for this challenge (maximum 3 logs per calendar day). Please continue tomorrow.',
            }),
          });
        }
        communityLogCount += 1;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'Progress recorded: +1.0 trips logged!',
            data: {
              challenge: {
                id: 1,
                title: 'Clean Metro Commuter Sprint',
                unit: 'trips',
              },
              new_progress_value: communityLogCount * 1.0,
              is_completed: false,
              co2_saved_increment_kg: 2.3,
            },
          }),
        });
      }

      // Default fallback for any unhandled GET/POST
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      });
    });

    // 1. Visit Register view
    await page.goto('/#register');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByRole('heading', { name: /create your/i })).toBeVisible({ timeout: 15000 });

    // Fill registration form
    await page.locator('#fullName').fill('Aarav Sharma');
    await page.locator('#email').fill('aarav.sharma@example.com');
    await page.locator('#password').fill('Password123!');
    await page.locator('#confirmPassword').fill('Password123!');
    await page.getByRole('button', { name: /register & start|create secure account|create account/i }).click();

    // 2. Onboarding step-by-step
    await expect(page.getByRole('heading', { name: /basic information/i })).toBeVisible();
    // Step 1: Continue
    await page.getByRole('button', { name: /continue/i }).click();
    // Step 2: Household members -> Continue
    await expect(page.getByText(/step 2 of 5/i)).toBeVisible();
    await page.getByRole('button', { name: /continue/i }).click();
    // Step 3: Lifestyle & Commute -> Continue
    await expect(page.getByText(/step 3 of 5/i)).toBeVisible();
    await page.getByRole('button', { name: /continue/i }).click();
    // Step 4: Preferences & Work -> Continue
    await expect(page.getByText(/step 4 of 5/i)).toBeVisible();
    await page.getByRole('button', { name: /continue/i }).click();
    // Step 5: Review -> Complete
    await expect(page.getByText(/step 5 of 5/i)).toBeVisible();
    const completeBtn = page.getByRole('button', { name: /complete.*launch/i });
    await completeBtn.scrollIntoViewIfNeeded();
    await completeBtn.click();

    // 3. Lands on Dashboard
    await expect(page).toHaveURL(/.*#dashboard/, { timeout: 15000 });
    await expect(page.locator('#main-content')).toBeVisible();
    await expect(page.getByText(/delhi|aqi 285/i).first()).toBeVisible({ timeout: 15000 });

    // 4. Daily Planner: Navigate, toggle item, reload, verify persistence
    await navigateTab(/daily.*planner/i);
    await expect(page.getByText(/shift morning jog indoors/i)).toBeVisible();
    const toggleButton = page.getByRole('button', { name: /mark shift morning jog indoors as completed/i });
    await toggleButton.click();
    // Verify item is now marked as completed
    await expect(page.getByRole('button', { name: /mark shift morning jog indoors as pending/i })).toBeVisible();

    // Reload page and verify state persistence
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await navigateTab(/daily.*planner/i);
    await expect(page.getByRole('button', { name: /mark shift morning jog indoors as pending/i })).toBeVisible();

    // 5. Indoor Air Optimizer
    await navigateTab(/indoor air coach/i);
    await expect(page.getByText(/window & ventilation advisory/i)).toBeVisible();
    await expect(page.getByText(/seal living room balcony doors/i)).toBeVisible();

    // 6. What-If Scenario Simulator
    await navigateTab(/what-if simulator/i);
    await expect(page.getByRole('heading', { name: /what-if scenario simulator/i })).toBeVisible();
    await expect(page.getByText(/live multi-factor trade-off/i)).toBeVisible();

    // 7. Impact Tracker: Log eco-trip
    await navigateTab(/impact tracker/i);
    await expect(page.getByRole('heading', { name: /environmental impact calculator/i })).toBeVisible();
    const logEcoBtn = page.getByRole('button', { name: /log (eco-trip|sustainable action)/i });
    await logEcoBtn.scrollIntoViewIfNeeded();
    await logEcoBtn.click();
    await expect(page.getByRole('heading', { name: /log a sustainable trip action|log.*trip action/i })).toBeVisible();
    const saveActionBtn = page.getByRole('button', { name: /save action/i });
    await saveActionBtn.scrollIntoViewIfNeeded();
    await saveActionBtn.click({ force: true });
    await expect(page.getByText(/switched commute to metro rail/i)).toBeVisible();

    // 8. Community Challenges: Join challenge, log progress & assert daily cap message
    await navigateTab(/community/i);
    await expect(page.getByText(/clean metro commuter sprint/i).first()).toBeVisible();
    // Join Challenge
    const joinBtn = page.getByRole('button', { name: /join challenge/i });
    await joinBtn.scrollIntoViewIfNeeded();
    await joinBtn.click({ force: true });
    await expect(page.getByRole('button', { name: /log \+1|\+1 log/i }).first()).toBeVisible();

    // Log progress until 3-log daily cap is hit
    for (let i = 0; i < 4; i++) {
      const logBtn = page.getByRole('button', { name: /log \+1|\+1 log/i }).first();
      await logBtn.waitFor({ state: 'visible' });
      await logBtn.scrollIntoViewIfNeeded();
      await logBtn.click({ force: true });
      await page.waitForTimeout(200);
    }

    // Assert daily cap message surfaces
    await expect(
      page.getByText(/daily log limit reached for this challenge|maximum 3 logs per calendar day/i)
    ).toBeVisible();

    // 9. Logout
    const menuAccountBtn = page.getByRole('button', { name: /user account menu/i });
    await menuAccountBtn.click({ force: true });
    const signOutBtn = page.getByRole('button', { name: /sign out/i });
    await signOutBtn.click({ force: true });
    await expect(page.getByRole('button', { name: /get started/i }).first()).toBeVisible();
  });
});
