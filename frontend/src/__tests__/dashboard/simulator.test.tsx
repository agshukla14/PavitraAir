import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WhatIfSimulator } from '@/features/dashboard/simulator/components/WhatIfSimulator';
import { api } from '@/api';
import {
  SimulatorDefaultsResponse,
  SimulatorRunResponse,
  LocationItem,
  AirQualityData,
} from '@/shared/types';

const MOCK_LOCATION: LocationItem = {
  name: 'New Delhi',
  state: 'Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  display_name: 'New Delhi, Delhi, India',
};

const MOCK_AIR_QUALITY: AirQualityData = {
  location: 'New Delhi',
  latitude: 28.6139,
  longitude: 77.209,
  aqi: 185,
  aqi_system: 'US AQI',
  aqi_system_disclaimer: 'Calculated according to US EPA AQI standards.',
  category: 'Unhealthy',
  pm25: 95.0,
  pm10: 160.0,
  co: 0.8,
  no2: 42.0,
  so2: 15.0,
  ozone: 30.0,
  temperature: 28,
  apparent_temperature: 30,
  humidity: 60,
  wind_speed: 8.5,
  wind_direction: 180,
  wind_compass: 'S',
  weather_description: 'Hazy',
  recorded_at: '2026-11-21T09:00:00Z',
  is_demo: false,
  data_source: 'Open-Meteo',
  data_type: 'atmospheric_model_estimate',
  attribution: 'Air quality data by Open-Meteo.com',
  insight: 'Severe haze present.',
};

const MOCK_DEFAULTS: SimulatorDefaultsResponse = {
  baseline_mode: 'petrol_car',
  target_mode: 'metro_rail',
  one_way_distance_km: 12.0,
  working_days_per_week: 5,
  wfh_days_per_week: 0,
  peak_traffic_avoidance: false,
  user_occupation: 'Software Engineer',
  user_city: 'New Delhi',
  current_aqi: 185,
  current_pm25: 95.0,
  current_aqi_category: 'Unhealthy',
  presets: [
    {
      id: 'preset_metro',
      title: 'Switch Commute to Metro',
      description: 'Shift daily transit to rapid electric rail transit.',
      target_mode: 'metro_rail',
      wfh_days_per_week: 0,
      peak_traffic_avoidance: false,
      badge: 'Top Clean Transit',
    },
    {
      id: 'preset_wfh_2days',
      title: '2 Days/Week Remote Work',
      description: 'Eliminate 40% of weekly vehicular commute via hybrid remote working.',
      target_mode: 'same_as_baseline',
      wfh_days_per_week: 2,
      peak_traffic_avoidance: false,
      badge: 'Zero Commute Days',
    },
  ],
  available_modes: [
    { mode_key: 'petrol_car', display_name: 'Petrol Car', category: 'private_motor', factor: 0.17 },
    { mode_key: 'metro_rail', display_name: 'Metro Rail', category: 'public_transit', factor: 0.015 },
  ],
};

const MOCK_RUN_RESPONSE: SimulatorRunResponse = {
  scenario_inputs: {
    baseline_mode: 'petrol_car',
    target_mode: 'metro_rail',
    one_way_distance_km: 12.0,
    working_days_per_week: 5,
    wfh_days_per_week: 0,
    peak_traffic_avoidance: false,
  },
  baseline_display_name: 'Petrol Car (Single Occupant)',
  target_display_name: 'Metro / Electric Rapid Transit',
  in_office_days_per_week: 5,
  baseline_weekly_km: 120.0,
  simulated_weekly_km: 120.0,
  carbon: {
    baseline_weekly_co2_kg: 20.4,
    simulated_weekly_co2_kg: 1.8,
    baseline_monthly_co2_kg: 81.6,
    simulated_monthly_co2_kg: 7.2,
    baseline_annual_co2_kg: 979.2,
    simulated_annual_co2_kg: 86.4,
    weekly_co2_saved_kg: 18.6,
    annual_co2_saved_kg: 892.8,
    percentage_co2_reduction: 91.2,
    tree_seedlings_equivalent: 41.0,
  },
  cost: {
    baseline_cost_per_km_inr: 7.14,
    target_cost_per_km_inr: 2.5,
    baseline_monthly_cost_inr: 3427.2,
    simulated_monthly_cost_inr: 1200.0,
    baseline_annual_cost_inr: 41126.4,
    simulated_annual_cost_inr: 14400.0,
    monthly_cost_savings_inr: 2227.2,
    annual_cost_savings_inr: 26726.4,
    percentage_cost_reduction: 65.0,
    cost_disclaimer: 'Estimated direct operating expenses (fuel, electricity tariff, or public transit ticket fare).',
  },
  exposure: {
    exposure_level: 'low_risk',
    exposure_badge: 'Enclosed Filtered Transit',
    exposure_title: 'High-Shielding Inhalation Defense',
    exposure_warning: 'Metro coaches and underground stations feature centralized air handling and mechanical filtration.',
    health_recommendation: 'Metro is the gold standard for high-pollution days: minimal emissions and enclosed shielding.',
    peak_traffic_benefit: null,
    current_city_aqi: 185,
    current_city_pm25: 95.0,
    current_aqi_category: 'Unhealthy',
    inhalation_factor_comparison: 'Station and train HVAC filters eliminate up to 50–70% of coarse and fine dust.',
  },
  assumptions: [
    {
      parameter: 'Petrol Fuel Price',
      value: '100.00',
      unit: '₹ / Liter',
      basis: 'Representative average retail price in Delhi and Ahmedabad.',
    },
    {
      parameter: 'Petrol Car Mileage',
      value: '14.0',
      unit: 'km / L',
      basis: 'Urban stop-and-go driving conditions for standard 1.2L–1.5L passenger car.',
    },
  ],
  methodology_notes:
    'Methodology & Uncertainty Disclosure: The PavitraAir What-If Simulator combines empirical CEA/IPCC emission factors with localized operational cost benchmarks.',
  transition_advice:
    'Acquire a transit smartcard to bypass ticket queues. Pair your metro route with short walking or e-rickshaw last-mile connections.',
  generation_source: 'gemini',
};

describe('WhatIfSimulator Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders simulator header, default inputs, presets, and outcome cards', async () => {
    vi.spyOn(api, 'getSimulatorDefaults').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_DEFAULTS,
    });
    vi.spyOn(api, 'runSimulation').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_RUN_RESPONSE,
    });

    render(<WhatIfSimulator location={MOCK_LOCATION} airQuality={MOCK_AIR_QUALITY} />);

    await waitFor(() => {
      expect(screen.getByText('What-If Scenario Simulator')).toBeInTheDocument();
    });

    // Preset chips
    expect(screen.getByText('Switch Commute to Metro')).toBeInTheDocument();
    expect(screen.getByText('2 Days/Week Remote Work')).toBeInTheDocument();

    // Outcome KPI values
    expect(screen.getByText('892.8')).toBeInTheDocument(); // annual_co2_saved_kg
    expect(screen.getByText('91.2% reduction')).toBeInTheDocument();
    expect(screen.getByText('Enclosed Filtered Transit')).toBeInTheDocument();
    expect(screen.getByText('High-Shielding Inhalation Defense')).toBeInTheDocument();

    // Recharts and transition advice
    expect(screen.getByText('Baseline vs. Simulated Outcome Comparison')).toBeInTheDocument();
    expect(screen.getByText(/Acquire a transit smartcard/)).toBeInTheDocument();
  });

  it('applies quick preset when preset chip is clicked', async () => {
    vi.spyOn(api, 'getSimulatorDefaults').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_DEFAULTS,
    });
    const runSpy = vi.spyOn(api, 'runSimulation').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_RUN_RESPONSE,
    });

    render(<WhatIfSimulator location={MOCK_LOCATION} airQuality={MOCK_AIR_QUALITY} />);

    await waitFor(() => {
      expect(screen.getByText('2 Days/Week Remote Work')).toBeInTheDocument();
    });

    const presetBtn = screen.getByText('2 Days/Week Remote Work');
    fireEvent.click(presetBtn);

    await waitFor(() => {
      expect(runSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          wfh_days_per_week: 2,
        })
      );
    });
  });

  it('recalculates scenario when user adjusts parameters and clicks button', async () => {
    vi.spyOn(api, 'getSimulatorDefaults').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_DEFAULTS,
    });
    const runSpy = vi.spyOn(api, 'runSimulation').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_RUN_RESPONSE,
    });

    render(<WhatIfSimulator location={MOCK_LOCATION} airQuality={MOCK_AIR_QUALITY} />);

    await waitFor(() => {
      expect(screen.getByText('Recalculate Scenario')).toBeInTheDocument();
    });

    const recalcBtn = screen.getByText('Recalculate Scenario');
    fireEvent.click(recalcBtn);

    await waitFor(() => {
      expect(runSpy).toHaveBeenCalled();
    });
  });

  it('toggles simulation assumptions accordion', async () => {
    vi.spyOn(api, 'getSimulatorDefaults').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_DEFAULTS,
    });
    vi.spyOn(api, 'runSimulation').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_RUN_RESPONSE,
    });

    render(<WhatIfSimulator location={MOCK_LOCATION} airQuality={MOCK_AIR_QUALITY} />);

    await waitFor(() => {
      expect(screen.getByText(/Simulation Assumptions & Indian Urban Cost Benchmarks/)).toBeInTheDocument();
    });

    const accordionBtn = screen.getByText(/Simulation Assumptions & Indian Urban Cost Benchmarks/);
    fireEvent.click(accordionBtn);

    await waitFor(() => {
      expect(screen.getByText('Petrol Fuel Price')).toBeInTheDocument();
      expect(screen.getByText('Petrol Car Mileage')).toBeInTheDocument();
    });
  });

  it('displays error notice on API failure and allows dismiss', async () => {
    vi.spyOn(api, 'getSimulatorDefaults').mockRejectedValue(new Error('Network error loading simulator'));

    render(<WhatIfSimulator location={MOCK_LOCATION} airQuality={MOCK_AIR_QUALITY} />);

    await waitFor(() => {
      expect(screen.getByText('Network error loading simulator')).toBeInTheDocument();
    });

    const dismissBtn = screen.getByText('Dismiss');
    fireEvent.click(dismissBtn);

    expect(screen.queryByText('Network error loading simulator')).not.toBeInTheDocument();
  });
});
