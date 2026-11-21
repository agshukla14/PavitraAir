import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DailyActionPlanner } from '../components/dashboard/DailyActionPlanner';
import { api } from '../services/api';
import { DailyActionPlan, LocationItem } from '../types';

const MOCK_LOCATION: LocationItem = {
  name: 'Ahmedabad',
  state: 'Gujarat',
  country: 'India',
  latitude: 23.0225,
  longitude: 72.5714,
  display_name: 'Ahmedabad, Gujarat, India',
};

const MOCK_PLAN: DailyActionPlan = {
  id: 101,
  user_id: 1,
  plan_date: '2026-11-20',
  location_name: 'Ahmedabad',
  summary: 'Air quality in Ahmedabad is Moderate (US AQI 120). Protect your morning commute and ventilate in the afternoon.',
  overall_status: 'moderate',
  generation_source: 'gemini',
  environmental_context: {
    location: 'Ahmedabad',
    aqi: 120,
    aqi_category: 'Moderate',
    pm25: 44.0,
    temperature: 28,
    weather_description: 'Hazy Sunshine',
  },
  total_items: 6,
  completed_items: 2,
  completion_percentage: 33.3,
  created_at: '2026-11-20T08:00:00Z',
  updated_at: '2026-11-20T08:00:00Z',
  items: [
    {
      id: 1,
      plan_id: 101,
      time_slot: 'morning',
      title: 'Equip Well-Fitted N95 Mask for Commute',
      description: 'Morning boundary-layer thermal inversion traps vehicular exhaust along arterial corridors.',
      category: 'commute',
      priority: 'high',
      action: 'Fasten N95 mask snugly before departing on your two-wheeler.',
      timing_reason: 'Morning rush hour pollution peaks between 8:00 AM and 10:00 AM.',
      is_completed: true,
      order_index: 0,
    },
    {
      id: 2,
      plan_id: 101,
      time_slot: 'morning',
      title: 'Keep Windows Latched & Pre-Run Purifier',
      description: 'Cool surface temperatures prevent vertical smoke dispersion. Keep windows sealed.',
      category: 'indoor_air',
      priority: 'medium',
      action: 'Keep windows closed and operate indoor HEPA purifier.',
      timing_reason: 'Morning ground thermal inversion traps smog near ground level.',
      is_completed: true,
      order_index: 1,
    },
    {
      id: 3,
      plan_id: 101,
      time_slot: 'afternoon',
      title: 'Controlled Midday Air Refresh',
      description: 'Solar heating elevates the atmospheric boundary layer, improving ventilation.',
      category: 'outdoor_window',
      priority: 'medium',
      action: 'Crack windows for 10-15 minutes of cross-ventilation.',
      timing_reason: 'Solar radiation creates optimal thermal convective dispersion.',
      is_completed: false,
      order_index: 2,
    },
    {
      id: 4,
      plan_id: 101,
      time_slot: 'afternoon',
      title: 'Hydrate Mucosa & Run Errands',
      description: 'Drink warm water to maintain moist respiratory mucous membranes.',
      category: 'household',
      priority: 'medium',
      action: 'Drink 2 glasses of water and complete outdoor errands.',
      timing_reason: 'Aids natural airway particulate clearance via mucociliary escalator.',
      is_completed: false,
      order_index: 3,
    },
    {
      id: 5,
      plan_id: 101,
      time_slot: 'evening',
      title: 'Swap Outdoor Cardio for Indoor Routine',
      description: 'Evening rush hour and nocturnal cooling create particulate peaks.',
      category: 'exercise',
      priority: 'high',
      action: 'Do indoor yoga or bodyweight exercises.',
      timing_reason: 'Outdoor vigorous exercise increases particulate inhalation 4-fold.',
      is_completed: false,
      order_index: 4,
    },
    {
      id: 6,
      plan_id: 101,
      time_slot: 'evening',
      title: 'Pre-Condition Bedroom Air with HEPA Filter',
      description: 'Turn on bedroom air purifier 45 minutes before sleep.',
      category: 'indoor_air',
      priority: 'high',
      action: 'Switch bedroom purifier to auto/night mode.',
      timing_reason: 'Provides 8 hours of respiratory recovery during sleep.',
      is_completed: false,
      order_index: 5,
    },
  ],
};

describe('DailyActionPlanner (Phase 5 Frontend)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders daily action plan with progress, environmental context, and AI badge', async () => {
    vi.spyOn(api, 'getTodayActionPlan').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_PLAN,
    });

    render(<DailyActionPlanner location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Daily Action Planner')).toBeInTheDocument();
    });

    // Check Gemini AI Active badge
    expect(screen.getByText('Gemini AI Active')).toBeInTheDocument();

    // Check summary and progress
    expect(
      screen.getByText(/Air quality in Ahmedabad is Moderate/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/2 of 6 actions completed/i)).toBeInTheDocument();
    expect(screen.getByText('33%')).toBeInTheDocument();

    // Check time slot headers
    expect(screen.getByText('Morning Routine')).toBeInTheDocument();
    expect(screen.getByText('Afternoon Strategy')).toBeInTheDocument();
    expect(screen.getByText('Evening & Night Preparation')).toBeInTheDocument();

    // Check items rendered
    expect(
      screen.getByText('Equip Well-Fitted N95 Mask for Commute')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Controlled Midday Air Refresh')
    ).toBeInTheDocument();
  });

  it('toggles item completion and updates progress bar', async () => {
    vi.spyOn(api, 'getTodayActionPlan').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_PLAN,
    });

    const updatedPlan: DailyActionPlan = {
      ...MOCK_PLAN,
      completed_items: 3,
      completion_percentage: 50.0,
      items: MOCK_PLAN.items.map((item) =>
        item.id === 3 ? { ...item, is_completed: true } : item
      ),
    };

    const toggleSpy = vi.spyOn(api, 'toggleActionItem').mockResolvedValue({
      success: true,
      message: 'Success',
      data: updatedPlan,
    });

    render(<DailyActionPlanner location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(
        screen.getByText('Controlled Midday Air Refresh')
      ).toBeInTheDocument();
    });

    // Toggle item 3 (Controlled Midday Air Refresh)
    const toggleButton = screen.getByLabelText(
      'Mark Controlled Midday Air Refresh as completed'
    );
    fireEvent.click(toggleButton);

    expect(toggleSpy).toHaveBeenCalledWith(3, true);

    await waitFor(() => {
      expect(screen.getByText('50%')).toBeInTheDocument();
    });
  });

  it('filters items by time slot tabs', async () => {
    vi.spyOn(api, 'getTodayActionPlan').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_PLAN,
    });

    render(<DailyActionPlanner location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Daily Action Planner')).toBeInTheDocument();
    });

    // Click "Morning (2)" tab
    const morningTab = screen.getByRole('button', { name: /Morning \(2\)/i });
    fireEvent.click(morningTab);

    // Morning items should be visible
    expect(
      screen.getByText('Equip Well-Fitted N95 Mask for Commute')
    ).toBeInTheDocument();

    // Afternoon and evening section headers should not be in document
    expect(screen.queryByText('Afternoon Strategy')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Evening & Night Preparation')
    ).not.toBeInTheDocument();
  });

  it('expands timing rationale when "Why this timing?" is clicked', async () => {
    vi.spyOn(api, 'getTodayActionPlan').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_PLAN,
    });

    render(<DailyActionPlanner location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(
        screen.getByText('Equip Well-Fitted N95 Mask for Commute')
      ).toBeInTheDocument();
    });

    const whyButtons = screen.getAllByText('Why this timing?');
    expect(whyButtons.length).toBeGreaterThan(0);

    // Click first timing button
    fireEvent.click(whyButtons[0]);

    await waitFor(() => {
      expect(
        screen.getByText(/Morning rush hour pollution peaks between 8:00 AM/i)
      ).toBeInTheDocument();
    });
  });

  it('triggers plan regeneration when "Regenerate Plan" is clicked', async () => {
    vi.spyOn(api, 'getTodayActionPlan').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_PLAN,
    });

    const refreshedPlan: DailyActionPlan = {
      ...MOCK_PLAN,
      summary: 'Regenerated plan with updated midday dispersion metrics.',
    };

    const regenSpy = vi.spyOn(api, 'regenerateActionPlan').mockResolvedValue({
      success: true,
      message: 'Success',
      data: refreshedPlan,
    });

    render(<DailyActionPlanner location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Regenerate Plan')).toBeInTheDocument();
    });

    const regenButton = screen.getByText('Regenerate Plan');
    fireEvent.click(regenButton);

    expect(regenSpy).toHaveBeenCalled();

    await waitFor(() => {
      expect(
        screen.getByText(/Regenerated plan with updated midday dispersion metrics/i)
      ).toBeInTheDocument();
    });
  });

  it('renders error state and retries on failure', async () => {
    vi.spyOn(api, 'getTodayActionPlan')
      .mockRejectedValueOnce(new Error('Network connectivity lost'))
      .mockResolvedValueOnce({
        success: true,
        message: 'Success',
        data: MOCK_PLAN,
      });

    render(<DailyActionPlanner location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText(/Network connectivity lost/i)).toBeInTheDocument();
    });

    const retryButton = screen.getByText('Retry');
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('Daily Action Planner')).toBeInTheDocument();
    });
  });
});
