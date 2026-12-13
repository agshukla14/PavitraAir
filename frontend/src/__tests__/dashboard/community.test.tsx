import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CommunityChallenges } from '@/features/dashboard/community/components/CommunityChallenges';
import { api } from '@/api';
import { CommunityOverviewResponse, LocationItem } from '@/shared/types';

const MOCK_LOCATION: LocationItem = {
  name: 'New Delhi',
  state: 'Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  display_name: 'New Delhi, Delhi, India',
};

const MOCK_OVERVIEW: CommunityOverviewResponse = {
  collective_impact: {
    total_members: 42,
    active_enrollments: 18,
    total_completed_challenges: 7,
    total_co2_saved_kg: 84.5,
    tree_seedlings_equivalent: 3.9,
    impact_disclaimer:
      'Collective impact calculated using IPCC carbon abatement factors across verified challenge completions.',
  },
  challenges: [
    {
      id: 1,
      slug: 'metro_master',
      title: 'Metro Commuter Streak',
      description: 'Shift 10 commuting journeys from solo private vehicles to electric rapid rail transit.',
      category: 'transport',
      target_value: 10,
      unit: 'trips',
      co2_impact_per_unit_kg: 1.86,
      total_co2_potential_kg: 18.6,
      duration_days: 30,
      difficulty: 'easy',
      is_active: true,
      participant_count: 14,
      user_participation: null,
    },
    {
      id: 2,
      slug: 'clean_sleep_sanctuary',
      title: 'Clean Sleep Sanctuary Week',
      description: 'Seal bedroom windows before dusk and pre-run your sleep sanctuary for 7 nights.',
      category: 'indoor_air',
      target_value: 7,
      unit: 'nights',
      co2_impact_per_unit_kg: 0.5,
      total_co2_potential_kg: 3.5,
      duration_days: 14,
      difficulty: 'easy',
      is_active: true,
      participant_count: 8,
      user_participation: {
        participation_id: 101,
        progress_value: 3,
        target_value: 7,
        unit: 'nights',
        progress_percentage: 42.9,
        is_completed: false,
        co2_saved_kg: 1.5,
        joined_at: '2026-11-20T10:00:00Z',
        completed_at: null,
      },
    },
    {
      id: 3,
      slug: 'anti_idling_champion',
      title: 'No-Idling Traffic Defender',
      description: 'Cut engine ignition at red lights longer than 20 seconds.',
      category: 'emission_reduction',
      target_value: 20,
      unit: 'sessions',
      co2_impact_per_unit_kg: 0.35,
      total_co2_potential_kg: 7.0,
      duration_days: 30,
      difficulty: 'easy',
      is_active: true,
      participant_count: 12,
      user_participation: {
        participation_id: 102,
        progress_value: 20,
        target_value: 20,
        unit: 'sessions',
        progress_percentage: 100.0,
        is_completed: true,
        co2_saved_kg: 7.0,
        joined_at: '2026-11-15T08:00:00Z',
        completed_at: '2026-11-21T09:00:00Z',
      },
    },
  ],
  leaderboard: [
    {
      rank: 1,
      user_id: 1,
      display_name: 'Priya P.',
      completed_challenges: 3,
      active_challenges: 1,
      total_co2_saved_kg: 24.5,
      is_current_user: false,
    },
    {
      rank: 2,
      user_id: 2,
      display_name: 'Ayush S.',
      completed_challenges: 1,
      active_challenges: 1,
      total_co2_saved_kg: 8.5,
      is_current_user: true,
    },
  ],
  current_user_rank: 2,
  privacy_assurance:
    'Privacy Guarantee: PavitraAir displays anonymized public callsigns only (e.g., Ayush S.). Personal emails and locations are protected.',
};

describe('CommunityChallenges Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(api, 'getCommunityOverview').mockResolvedValue({
      success: true,
      message: 'Overview fetched successfully',
      data: MOCK_OVERVIEW,
    });
  });

  it('renders header, collective impact KPIs, and privacy guarantee', async () => {
    render(<CommunityChallenges location={MOCK_LOCATION} />);

    // Check title and location
    await waitFor(() => {
      expect(screen.getByText('Community Clean-Air Challenges')).toBeInTheDocument();
      expect(screen.getByText(/New Delhi/)).toBeInTheDocument();
    });

    // Check KPI numbers
    expect(screen.getByText('42')).toBeInTheDocument(); // Members
    expect(screen.getByText('18')).toBeInTheDocument(); // Enrollments
    expect(screen.getByText('7')).toBeInTheDocument(); // Completed Milestones
    expect(screen.getByText(/84.5/)).toBeInTheDocument(); // kg CO2 saved
    expect(screen.getByText(/3.9 tree seedlings/)).toBeInTheDocument();

    // Check Privacy assurance
    expect(screen.getByText(/Zero PII Public Exposure/i)).toBeInTheDocument();
  });

  it('filters challenges by category tab', async () => {
    render(<CommunityChallenges location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Metro Commuter Streak')).toBeInTheDocument();
      expect(screen.getByText('Clean Sleep Sanctuary Week')).toBeInTheDocument();
      expect(screen.getByText('No-Idling Traffic Defender')).toBeInTheDocument();
    });

    // Click 'Indoor Air' filter tab
    const indoorTab = screen.getByRole('button', { name: /Indoor Air/i });
    fireEvent.click(indoorTab);

    // Metro master (transport) should disappear, Clean Sleep Sanctuary should remain
    expect(screen.queryByText('Metro Commuter Streak')).not.toBeInTheDocument();
    expect(screen.getByText('Clean Sleep Sanctuary Week')).toBeInTheDocument();

    // Switch back to 'All Challenges'
    const allTab = screen.getByRole('button', { name: /All Challenges/i });
    fireEvent.click(allTab);
    expect(screen.getByText('Metro Commuter Streak')).toBeInTheDocument();
  });

  it('allows user to join an un-enrolled challenge', async () => {
    const joinSpy = vi.spyOn(api, 'joinCommunityChallenge').mockResolvedValue({
      success: true,
      message: 'Enrolled',
      data: {
        ...MOCK_OVERVIEW.challenges[0],
        participant_count: 15,
        user_participation: {
          participation_id: 103,
          progress_value: 0,
          target_value: 10,
          unit: 'trips',
          progress_percentage: 0,
          is_completed: false,
          co2_saved_kg: 0,
          joined_at: new Date().toISOString(),
          completed_at: null,
        },
      },
    });

    render(<CommunityChallenges location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Metro Commuter Streak')).toBeInTheDocument();
    });

    const joinBtn = screen.getByRole('button', { name: /Join Challenge/i });
    fireEvent.click(joinBtn);

    await waitFor(() => {
      expect(joinSpy).toHaveBeenCalledWith(1);
    });
  });

  it('allows user to log progress on an active challenge', async () => {
    const logSpy = vi.spyOn(api, 'logCommunityProgress').mockResolvedValue({
      success: true,
      message: 'Progress recorded',
      data: {
        challenge: {
          ...MOCK_OVERVIEW.challenges[1],
        },
        new_progress_value: 4,
        is_completed: false,
        co2_saved_increment_kg: 0.5,
      },
    });

    render(<CommunityChallenges location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Clean Sleep Sanctuary Week')).toBeInTheDocument();
    });

    // Find the log progress button for Clean Sleep Sanctuary
    const logBtn = screen.getByRole('button', { name: /Log \+1 nights/i });
    expect(logBtn).toBeInTheDocument();
    fireEvent.click(logBtn);

    await waitFor(() => {
      expect(logSpy).toHaveBeenCalledWith(2, { increment: 1 });
    });
  });

  it('renders privacy-safe leaderboard with ranking and user highlight', async () => {
    render(<CommunityChallenges location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText('Community Clean-Air Leaderboard')).toBeInTheDocument();
    });

    // Check rank callout
    expect(screen.getByText(/Your Community Rank: #2/)).toBeInTheDocument();

    // Check leaderboard participants
    expect(screen.getByText('Priya P.')).toBeInTheDocument();
    expect(screen.getByText('Ayush S.')).toBeInTheDocument();
    expect(screen.getByText('You')).toBeInTheDocument();
  });

  it('displays error state with Retry button when overview API fails and retries on click', async () => {
    const overviewSpy = vi.spyOn(api, 'getCommunityOverview')
      .mockRejectedValueOnce(new Error('Network connection timeout'))
      .mockResolvedValueOnce({
        success: true,
        message: 'Overview fetched successfully',
        data: MOCK_OVERVIEW,
      });

    render(<CommunityChallenges location={MOCK_LOCATION} />);

    await waitFor(() => {
      expect(screen.getByText(/Network connection timeout/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Retry Connection/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Retry Connection/i }));

    await waitFor(() => {
      expect(overviewSpy).toHaveBeenCalledTimes(2);
      expect(screen.getByText('Community Clean-Air Challenges')).toBeInTheDocument();
    });
  });
});
