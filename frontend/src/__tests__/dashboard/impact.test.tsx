import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ImpactTracker } from '@/features/dashboard/impact/components/ImpactTracker';
import { api } from '@/api';
import {
  ImpactSummaryResponse,
  EmissionFactorItem,
  LocationItem,
} from '@/shared/types';

const MOCK_LOCATION: LocationItem = {
  name: 'New Delhi',
  state: 'Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  display_name: 'New Delhi, Delhi, India',
};

const MOCK_FACTORS: EmissionFactorItem[] = [
  {
    mode_key: 'petrol_car',
    display_name: 'Petrol Car',
    factor_kg_co2_per_km: 0.17,
    description: 'Average Indian mid-size petrol passenger car (~14 km/L fuel economy)',
  },
  {
    mode_key: 'metro_rail',
    display_name: 'Metro / Electric Rail',
    factor_kg_co2_per_km: 0.015,
    description: 'Delhi Metro / Mass Rapid Transit System per passenger-km',
  },
  {
    mode_key: 'diesel_bus',
    display_name: 'Diesel City Bus',
    factor_kg_co2_per_km: 0.035,
    description: 'Urban municipal state transport bus at ~40 average passenger occupancy',
  },
  {
    mode_key: 'cycling',
    display_name: 'Cycling (Active Mobility)',
    factor_kg_co2_per_km: 0.0,
    description: 'Human-powered bicycle (zero direct combustion)',
  },
];

const MOCK_SUMMARY: ImpactSummaryResponse = {
  baseline: {
    baseline_mode: 'petrol_car',
    baseline_display_name: 'Petrol Car',
    one_way_km: 15.0,
    weekly_km: 150.0,
    weekly_co2_kg: 25.5,
    monthly_co2_kg: 102.0,
    annual_co2_kg: 1224.0,
  },
  mode_comparisons: [
    {
      mode_key: 'petrol_car',
      display_name: 'Petrol Car (Solo Driver)',
      category: 'private_motor',
      factor_kg_co2_per_km: 0.17,
      weekly_co2_kg: 25.5,
      annual_co2_kg: 1224.0,
      potential_annual_savings_kg: 0.0,
      is_user_baseline: true,
    },
    {
      mode_key: 'metro_rail',
      display_name: 'Metro / Electric Rail',
      category: 'public_transit',
      factor_kg_co2_per_km: 0.015,
      weekly_co2_kg: 2.25,
      annual_co2_kg: 108.0,
      potential_annual_savings_kg: 1116.0,
      is_user_baseline: false,
    },
    {
      mode_key: 'diesel_bus',
      display_name: 'Diesel City Bus',
      category: 'public_transit',
      factor_kg_co2_per_km: 0.035,
      weekly_co2_kg: 5.25,
      annual_co2_kg: 252.0,
      potential_annual_savings_kg: 972.0,
      is_user_baseline: false,
    },
    {
      mode_key: 'cycling',
      display_name: 'Cycling (Active Mobility)',
      category: 'active_mobility',
      factor_kg_co2_per_km: 0.0,
      weekly_co2_kg: 0.0,
      annual_co2_kg: 0.0,
      potential_annual_savings_kg: 1224.0,
      is_user_baseline: false,
    },
  ],
  total_co2_saved_kg: 4.65,
  total_distance_km: 30.0,
  total_actions_logged: 2,
  tree_seedlings_equivalent: 0.2,
  recent_logs: [
    {
      id: 1,
      user_id: 1,
      action_type: 'commute_switch',
      title: 'Commute Switch: Metro instead of Car',
      baseline_mode: 'petrol_car',
      switched_mode: 'metro_rail',
      distance_km: 15.0,
      co2_saved_kg: 2.325,
      note: 'Avoided ring road traffic and severe haze',
      logged_at: '2026-11-21T08:30:00Z',
      created_at: '2026-11-21T08:30:00Z',
    },
    {
      id: 2,
      user_id: 1,
      action_type: 'commute_switch',
      title: 'Commute Switch: Metro Return Trip',
      baseline_mode: 'petrol_car',
      switched_mode: 'metro_rail',
      distance_km: 15.0,
      co2_saved_kg: 2.325,
      note: 'Evening return via Delhi Metro Yellow Line',
      logged_at: '2026-11-21T18:00:00Z',
      created_at: '2026-11-21T18:00:00Z',
    },
  ],
  methodology_disclosure:
    'Emission metrics are calculated using empirical factors derived from the Central Electricity Authority (CEA) CO₂ Baseline Database for the Indian Power Sector (v19) and IPCC guidelines.',
  scientific_distinction_note:
    'Scientific Distinction: Greenhouse Gas (CO₂e) vs. Local Particulate Exposure (PM2.5 / PM10). Carbon dioxide equivalent (CO₂e) measures global atmospheric greenhouse warming potential. It does not measure local particulate toxicity or health risk.',
};

describe('ImpactTracker Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders KPI summary cards, user baseline, and tree seedling equivalence', async () => {
    vi.spyOn(api, 'getImpactSummary').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_SUMMARY,
    });
    vi.spyOn(api, 'getEmissionFactors').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_FACTORS,
    });

    render(<ImpactTracker location={MOCK_LOCATION} />);

    // Expect loading state first or wait for content
    await waitFor(() => {
      expect(screen.getByText('Environmental Impact Calculator')).toBeInTheDocument();
    });

    // Check KPIs
    expect(screen.getByText('25.5')).toBeInTheDocument(); // weekly_co2_kg
    expect(screen.getByText('4.7')).toBeInTheDocument(); // total_co2_saved_kg rounded to 1 decimal: 4.65 -> 4.7
    expect(screen.getByText('0.2')).toBeInTheDocument(); // tree seedlings
    expect(screen.getByText('1224')).toBeInTheDocument(); // max potential savings
    expect(screen.getByText('2 actions')).toBeInTheDocument();

    // Active Profile Station
    expect(screen.getByText(/Active Profile Station: New Delhi/)).toBeInTheDocument();
  });

  it('renders modal shift matrix and identifies current baseline', async () => {
    vi.spyOn(api, 'getImpactSummary').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_SUMMARY,
    });
    vi.spyOn(api, 'getEmissionFactors').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_FACTORS,
    });

    render(<ImpactTracker location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Modal Shift Potential Matrix')).toBeInTheDocument();
    });

    // Current badge on baseline
    expect(screen.getByText('Current')).toBeInTheDocument();
    expect(screen.getByText('-1116 kg/yr')).toBeInTheDocument();
  });

  it('calculates single-trip shift savings dynamically in simulator', async () => {
    vi.spyOn(api, 'getImpactSummary').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_SUMMARY,
    });
    vi.spyOn(api, 'getEmissionFactors').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_FACTORS,
    });

    render(<ImpactTracker location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Single-Trip Shift Simulator')).toBeInTheDocument();
    });

    // At default 15 km (from baseline): Petrol Car (0.170) = 2.55 kg; Metro (0.015) = 0.225 kg -> Saved = 2.33 kg
    expect(screen.getByText(/\+2.32 kg CO₂e Saved|\+2.33 kg CO₂e Saved/)).toBeInTheDocument();
  });

  it('records a new sustainable trip action and submits to API', async () => {
    vi.spyOn(api, 'getImpactSummary').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_SUMMARY,
    });
    vi.spyOn(api, 'getEmissionFactors').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_FACTORS,
    });
    const logSpy = vi.spyOn(api, 'logSustainabilityAction').mockResolvedValue({
      success: true,
      message: 'Success',
      data: {
        id: 3,
        user_id: 1,
        action_type: 'commute_switch',
        title: 'New Metro Trip',
        baseline_mode: 'petrol_car',
        switched_mode: 'metro_rail',
        distance_km: 15.0,
        co2_saved_kg: 2.325,
        note: 'Smooth commute',
        logged_at: '2026-11-21T09:00:00Z',
        created_at: '2026-11-21T09:00:00Z',
      },
    });

    render(<ImpactTracker location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Single-Trip Shift Simulator')).toBeInTheDocument();
    });

    // Click Record In My Log
    const recordBtn = screen.getByText('Record In My Log');
    fireEvent.click(recordBtn);

    // Modal/Form should now be open
    await waitFor(() => {
      expect(screen.getByText('Log a Sustainable Trip Action')).toBeInTheDocument();
    });

    // Submit form
    const saveBtn = screen.getByText('Save Action to History');
    const form = saveBtn.closest('form')!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(logSpy).toHaveBeenCalled();
    });
  });

  it('deletes an action log entry when confirmed', async () => {
    window.confirm = vi.fn().mockReturnValue(true);
    vi.spyOn(api, 'getImpactSummary').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_SUMMARY,
    });
    vi.spyOn(api, 'getEmissionFactors').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_FACTORS,
    });
    const deleteSpy = vi.spyOn(api, 'deleteSustainabilityAction').mockResolvedValue({
      success: true,
      message: 'Success',
      data: true,
    });

    render(<ImpactTracker location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Recorded Sustainability Action History')).toBeInTheDocument();
    });

    const deleteButtons = screen.getAllByTitle('Delete this entry');
    expect(deleteButtons.length).toBe(2);

    fireEvent.click(deleteButtons[0]);

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(1);
    });
  });

  it('renders mandatory scientific distinction warning and methodology accordion', async () => {
    vi.spyOn(api, 'getImpactSummary').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_SUMMARY,
    });
    vi.spyOn(api, 'getEmissionFactors').mockResolvedValue({
      success: true,
      message: 'Success',
      data: MOCK_FACTORS,
    });

    render(<ImpactTracker location={MOCK_LOCATION} />);

    await waitFor(() => {
      const calloutHeaders = screen.getAllByText(
        /Scientific Distinction: Greenhouse Gas \(CO₂e\) vs\. Local Particulate Exposure/
      );
      expect(calloutHeaders.length).toBeGreaterThan(0);
    });

    // Accordion toggle
    const accordionBtn = screen.getByText(/Transparent Methodology & Indian Urban Emission Factors/);
    fireEvent.click(accordionBtn);

    await waitFor(() => {
      expect(screen.getByText(/Central Electricity Authority/)).toBeInTheDocument();
      expect(screen.getByText('Mobility Mode')).toBeInTheDocument();
    });
  });

  it('displays error notice on failure and allows dismissing', async () => {
    vi.spyOn(api, 'getImpactSummary').mockRejectedValue(new Error('Network connection timeout'));
    vi.spyOn(api, 'getEmissionFactors').mockResolvedValue({
      success: true,
      message: 'Success',
      data: [],
    });

    render(<ImpactTracker location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Network connection timeout')).toBeInTheDocument();
    });

    const dismissBtn = screen.getByText('Dismiss');
    fireEvent.click(dismissBtn);

    expect(screen.queryByText('Network connection timeout')).not.toBeInTheDocument();
  });
});
