import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { buildTimelinePoints, ModuleLoadingSkeleton, DEFAULT_LOCATION } from '@/features/dashboard/components/dashboardUtils';
import { DashboardOverviewTab } from '@/features/dashboard/components/DashboardOverviewTab';
import { DashboardPage } from '@/features/dashboard/components/DashboardPage';
import { api } from '@/api';

describe('Dashboard Page, Header & Utils', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('buildTimelinePoints parses past and forecast items into 3-hour bucket points', () => {
    const past = [
      { time: '2026-11-23T00:00:00Z', us_aqi: 120, pm25: 45, pm10: 90, category: 'Unhealthy for Sensitive Groups' },
      { time: '2026-11-23T01:00:00Z', us_aqi: 125, pm25: 48, pm10: 95, category: 'Unhealthy for Sensitive Groups' },
      { time: '2026-11-23T02:00:00Z', us_aqi: 130, pm25: 50, pm10: 100, category: 'Unhealthy for Sensitive Groups' },
      { time: '2026-11-23T03:00:00Z', us_aqi: 135, pm25: 52, pm10: 105, category: 'Unhealthy for Sensitive Groups' },
    ];
    const fc = [
      { time: '2026-11-23T04:00:00Z', us_aqi: 140, pm25: 55, pm10: 110, category: 'Unhealthy for Sensitive Groups' },
    ];

    const points = buildTimelinePoints(past as any, fc as any);
    expect(points.length).toBe(3); // index 0, index 3 from past, index 0 from fc
    expect(points[0].isForecast).toBe(false);
    expect(points[2].isForecast).toBe(true);

    const empty = buildTimelinePoints();
    expect(empty).toEqual([]);
  });

  it('renders ModuleLoadingSkeleton correctly', () => {
    const { container } = render(<ModuleLoadingSkeleton />);
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
  });

  it('renders DashboardHeader with notifications and user profile dropdown', () => {
    const onToggleDemo = vi.fn();
    const onRefresh = vi.fn();
    const onSettings = vi.fn();
    const onLogout = vi.fn();
    const onLocation = vi.fn();

    render(
      <DashboardHeader
        user={{ id: 1, full_name: 'Aarav Sharma', email: 'aarav@example.com' } as any}
        selectedLocation={DEFAULT_LOCATION}
        isDemoMode={false}
        isLoading={false}
        isRefreshing={false}
        airQuality={{ aqi: 180, category: 'Unhealthy', category_meta: { alert: 'Limit outdoor exercise' } } as any}
        onOpenMobileSidebar={() => {}}
        onOpenLocationModal={onLocation}
        onToggleDemoMode={onToggleDemo}
        onRefreshTelemetry={onRefresh}
        onNavigateSettings={onSettings}
        onLogout={onLogout}
      />
    );

    expect(screen.getByText(/New Delhi/i)).toBeInTheDocument();

    // Toggle demo mode
    fireEvent.click(screen.getByTitle(/toggle simulated smog day/i));
    expect(onToggleDemo).toHaveBeenCalled();

    // Refresh telemetry
    fireEvent.click(screen.getByTitle(/refresh telemetry readings/i));
    expect(onRefresh).toHaveBeenCalled();

    // Open notifications
    const bellBtn = screen.getByLabelText(/environmental alerts/i);
    fireEvent.click(bellBtn);
    expect(screen.getByText(/Atmospheric Alerts/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Close/i));

    // Open user profile dropdown
    const avatarBtn = screen.getByLabelText(/user account menu/i);
    fireEvent.click(avatarBtn);
    expect(screen.getByText(/Aarav Sharma/i)).toBeInTheDocument();
    expect(screen.getByText(/aarav@example.com/i)).toBeInTheDocument();

    // Settings navigation
    fireEvent.click(screen.getByText(/Profile & Settings/i));
    expect(onSettings).toHaveBeenCalled();

    // Open again for logout
    fireEvent.click(avatarBtn);
    fireEvent.click(screen.getByText(/Sign Out/i));
    expect(onLogout).toHaveBeenCalled();
  });

  it('renders DashboardOverviewTab with live widgets', () => {
    render(
      <DashboardOverviewTab
        user={{ id: 1, full_name: 'Aarav Sharma' } as any}
        selectedLocation={DEFAULT_LOCATION}
        airQuality={{ aqi: 75, category: 'Moderate', pm25: 22, pm10: 45, generated_at: new Date().toISOString() } as any}
        weather={{ temperature: 26, humidity: 55, weather_description: 'Clear Sky' } as any}
        timelinePoints={[]}
        personalizedRecs={[]}
        recsSource="rule_based_fallback"
        recsLimitations={[]}
        isLoading={false}
        isRecsLoading={false}
        isRecsRefreshing={false}
        errorMessage={null}
        onRetryConnection={() => {}}
        onOpenLocationModal={() => {}}
        onRefreshRecs={() => {}}
      />
    );

    expect(screen.getByText(/US AQI 75/i)).toBeInTheDocument();
  });

  it('renders DashboardPage and switches tabs', async () => {
    vi.spyOn(api, 'getCurrentAirQuality').mockResolvedValue({
      success: true,
      data: { aqi: 120, category: 'Unhealthy for Sensitive Groups', location: 'New Delhi' } as any,
    });
    vi.spyOn(api, 'getCurrentWeather').mockResolvedValue({
      success: true,
      data: { temperature: 24, humidity: 60 } as any,
    });
    vi.spyOn(api, 'getAirQualityHistory').mockResolvedValue({ success: true, data: { hourly: [] } as any });
    vi.spyOn(api, 'getAirQualityForecast').mockResolvedValue({ success: true, data: { hourly: [] } as any });
    vi.spyOn(api, 'getPersonalizedRecommendations').mockResolvedValue({
      success: true,
      data: { summary: 'Stay safe', recommendations: [] } as any,
    });
    vi.spyOn(api, 'getHealth').mockResolvedValue({ status: 'healthy' } as any);

    render(<DashboardPage onNavigateLanding={() => {}} />);

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /PavitraAir/i })[0]).toBeInTheDocument();
    });

    // Switch to Daily Planner
    const plannerBtns = screen.getAllByRole('button', { name: /Daily Action Planner/i });
    fireEvent.click(plannerBtns[0]);

    // Switch to Indoor Air Coach
    const indoorBtns = screen.getAllByRole('button', { name: /Indoor Air Coach/i });
    fireEvent.click(indoorBtns[0]);

    // Switch to Impact Tracker
    const impactBtns = screen.getAllByRole('button', { name: /Impact Tracker/i });
    fireEvent.click(impactBtns[0]);

    // Switch to What-If Simulator
    const simBtns = screen.getAllByRole('button', { name: /What-If Simulator/i });
    fireEvent.click(simBtns[0]);

    // Switch to Community
    const commBtns = screen.getAllByRole('button', { name: /Community/i });
    fireEvent.click(commBtns[0]);
  });
});
