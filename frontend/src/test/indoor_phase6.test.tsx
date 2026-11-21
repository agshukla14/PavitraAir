import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { IndoorAirOptimizer } from '../components/dashboard/IndoorAirOptimizer';
import { api } from '../services/api';
import { IndoorGuidancePlan, LocationItem } from '../types';

const MOCK_LOCATION: LocationItem = {
  name: 'Ahmedabad',
  state: 'Gujarat',
  country: 'India',
  latitude: 23.0225,
  longitude: 72.5714,
  display_name: 'Ahmedabad, Gujarat, India',
};

const MOCK_INDOOR_PLAN: IndoorGuidancePlan = {
  id: 201,
  user_id: 1,
  plan_date: '2026-11-20',
  location_name: 'Ahmedabad',
  ventilation_status: 'Keep Sealed',
  ventilation_summary: 'Outdoor air in Ahmedabad is Unhealthy for Sensitive Groups (US AQI 128, PM2.5 46.0 µg/m³). Keep all windows and doors closed.',
  purifier_strategy_summary: 'Establish a clean-room sleep sanctuary: keep bedroom windows tightly latched, seal door draft gaps with a rolled damp cloth.',
  overall_status: 'sensitive',
  generation_source: 'gemini',
  environmental_context: {
    location: 'Ahmedabad',
    aqi: 128,
    aqi_category: 'Unhealthy for Sensitive Groups',
    pm25: 46.0,
    temperature: 30,
    weather_description: 'Haze',
  },
  safety_disclosure: 'Modeled guidance derived from outdoor atmospheric telemetry and household lifestyle profiles. PavitraAir does not assume physical indoor hardware sensors are installed. Recommendations provide preventive behavioral interventions.',
  total_items: 4,
  completed_items: 1,
  completion_percentage: 25.0,
  created_at: '2026-11-20T08:00:00Z',
  updated_at: '2026-11-20T08:00:00Z',
  items: [
    {
      id: 1,
      plan_id: 201,
      zone: 'kitchen',
      title: 'Operate Exhaust Chimney & Cover Pots During Cooking',
      description: 'High-heat cooking and frying aerosolize oil droplets and release ultrafine particles.',
      action: 'Switch on kitchen exhaust chimney 2 minutes before cooking and cover pans with lids.',
      rationale: 'Pan lids reduce oil aerosolization by up to 60%, while mechanical exhaust captures ultrafine combustion byproducts.',
      priority: 'high',
      is_completed: true,
      order_index: 0,
    },
    {
      id: 2,
      plan_id: 201,
      zone: 'bedroom',
      title: 'Seal Bedroom Sleeping Sanctuary Against Nocturnal Smog',
      description: 'Ground-level smog peaks overnight due to planetary boundary layer subsidence.',
      action: 'Firmly latch bedroom windows before dusk and place a damp towel by drafty exterior doors.',
      rationale: 'Physical perimeter sealing reduces nocturnal particulate infiltration into the sleeping breathing zone.',
      priority: 'high',
      is_completed: false,
      order_index: 1,
    },
    {
      id: 3,
      plan_id: 201,
      zone: 'living_area',
      title: 'Establish Entryway Particle Barrier & Cross-Draft Control',
      description: 'Footwear and outdoor outerwear carry road dust and heavy particles into common spaces.',
      action: 'Remove outdoor shoes at the entryway and inspect external door weatherstripping.',
      rationale: 'Up to 60% of indoor floor dust originates from tracked-in outdoor shoes.',
      priority: 'medium',
      is_completed: false,
      order_index: 2,
    },
    {
      id: 4,
      plan_id: 201,
      zone: 'cleaning',
      title: 'Damp Microfiber Mopping & Eliminate Indoor Combustion',
      description: 'Dry sweeping with traditional brooms resuspends settled fine particles into the breathing zone.',
      action: 'Damp-mop hard floors with clean water and wipe desks with moist microfiber cloths.',
      rationale: 'Damp wiping binds and removes particulate matter without resuspension.',
      priority: 'high',
      is_completed: false,
      order_index: 3,
    },
  ],
};

describe('IndoorAirOptimizer (Phase 6 Frontend)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders indoor guidance plan with ventilation status, safety disclosure, and AI badge', async () => {
    vi.spyOn(api, 'getIndoorGuidance').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_INDOOR_PLAN,
    });

    render(<IndoorAirOptimizer location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Indoor Air Quality Optimizer')).toBeInTheDocument();
    });

    // Check Gemini AI Active badge
    expect(screen.getByText('Gemini AI Active')).toBeInTheDocument();

    // Check Modeled Guidance Disclosure Banner
    expect(screen.getByText(/Modeled Guidance Disclosure:/i)).toBeInTheDocument();
    expect(
      screen.getByText(/PavitraAir does not assume physical indoor hardware sensors are installed/i)
    ).toBeInTheDocument();

    // Check Window & Ventilation Advisory
    expect(screen.getByText('Window & Ventilation Advisory')).toBeInTheDocument();
    expect(screen.getByText('Keep Sealed')).toBeInTheDocument();

    // Check Filtration Strategy Card
    expect(screen.getByText('Filtration & Barrier Strategy')).toBeInTheDocument();
    expect(
      screen.getByText(/Establish a clean-room sleep sanctuary/i)
    ).toBeInTheDocument();

    // Check Checklist Progress
    expect(screen.getByText('1 of 4 interventions executed')).toBeInTheDocument();
    expect(screen.getByText('25%')).toBeInTheDocument();

    // Check items rendered
    expect(
      screen.getByText('Operate Exhaust Chimney & Cover Pots During Cooking')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Seal Bedroom Sleeping Sanctuary Against Nocturnal Smog')
    ).toBeInTheDocument();
  });

  it('toggles indoor action item completion and updates progress bar', async () => {
    vi.spyOn(api, 'getIndoorGuidance').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_INDOOR_PLAN,
    });

    const updatedPlan: IndoorGuidancePlan = {
      ...MOCK_INDOOR_PLAN,
      completed_items: 2,
      completion_percentage: 50.0,
      items: MOCK_INDOOR_PLAN.items.map((item) =>
        item.id === 2 ? { ...item, is_completed: true } : item
      ),
    };

    const toggleSpy = vi.spyOn(api, 'toggleIndoorItem').mockResolvedValue({
      success: true,
      message: 'Success',
      data: updatedPlan,
    });

    render(<IndoorAirOptimizer location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(
        screen.getByText('Seal Bedroom Sleeping Sanctuary Against Nocturnal Smog')
      ).toBeInTheDocument();
    });

    // Toggle item 2 (Bedroom)
    const toggleButton = screen.getByLabelText(
      'Mark Seal Bedroom Sleeping Sanctuary Against Nocturnal Smog as completed'
    );
    fireEvent.click(toggleButton);

    expect(toggleSpy).toHaveBeenCalledWith(2, true);

    await waitFor(() => {
      expect(screen.getByText('50%')).toBeInTheDocument();
      expect(screen.getByText('2 of 4 interventions executed')).toBeInTheDocument();
    });
  });

  it('filters items by zone tabs', async () => {
    vi.spyOn(api, 'getIndoorGuidance').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_INDOOR_PLAN,
    });

    render(<IndoorAirOptimizer location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Indoor Air Quality Optimizer')).toBeInTheDocument();
    });

    // Click "Kitchen & Cooking" tab
    const kitchenTab = screen.getByRole('button', { name: /Kitchen & Cooking/i });
    fireEvent.click(kitchenTab);

    // Kitchen item should be visible
    expect(
      screen.getByText('Operate Exhaust Chimney & Cover Pots During Cooking')
    ).toBeInTheDocument();

    // Bedroom and Cleaning items should not be visible
    expect(
      screen.queryByText('Seal Bedroom Sleeping Sanctuary Against Nocturnal Smog')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Damp Microfiber Mopping & Eliminate Indoor Combustion')
    ).not.toBeInTheDocument();
  });

  it('expands scientific rationale when clicked', async () => {
    vi.spyOn(api, 'getIndoorGuidance').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_INDOOR_PLAN,
    });

    render(<IndoorAirOptimizer location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(
        screen.getByText('Operate Exhaust Chimney & Cover Pots During Cooking')
      ).toBeInTheDocument();
    });

    const rationaleButtons = screen.getAllByText('Scientific Rationale');
    expect(rationaleButtons.length).toBeGreaterThan(0);

    // Click first rationale button
    fireEvent.click(rationaleButtons[0]);

    await waitFor(() => {
      expect(
        screen.getByText(/Pan lids reduce oil aerosolization by up to 60%/i)
      ).toBeInTheDocument();
    });
  });

  it('triggers guidance refresh when "Refresh Guidance" is clicked', async () => {
    vi.spyOn(api, 'getIndoorGuidance').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_INDOOR_PLAN,
    });

    const refreshedPlan: IndoorGuidancePlan = {
      ...MOCK_INDOOR_PLAN,
      ventilation_summary: 'Refreshed midday ventilation window active.',
    };

    const refreshSpy = vi.spyOn(api, 'refreshIndoorGuidance').mockResolvedValue({
      success: true,
      message: 'Success',
      data: refreshedPlan,
    });

    render(<IndoorAirOptimizer location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Refresh Guidance')).toBeInTheDocument();
    });

    const refreshButton = screen.getByText('Refresh Guidance');
    fireEvent.click(refreshButton);

    expect(refreshSpy).toHaveBeenCalled();

    await waitFor(() => {
      expect(
        screen.getByText(/Refreshed midday ventilation window active/i)
      ).toBeInTheDocument();
    });
  });

  it('renders error state and retries on failure', async () => {
    vi.spyOn(api, 'getIndoorGuidance')
      .mockRejectedValueOnce(new Error('Backend service timeout'))
      .mockResolvedValueOnce({
        success: true,
        message: 'Success',
        data: MOCK_INDOOR_PLAN,
      });

    render(<IndoorAirOptimizer location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText(/Backend service timeout/i)).toBeInTheDocument();
    });

    const retryButton = screen.getByText('Retry');
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('Indoor Air Quality Optimizer')).toBeInTheDocument();
    });
  });
});
