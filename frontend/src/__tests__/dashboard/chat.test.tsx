import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RecommendationsSection } from '@/features/dashboard/chat/components/RecommendationsSection';
import { AirQualityChat } from '@/features/dashboard/chat/components/AirQualityChat';
import { api } from '@/api';
import { RecommendationItem, LocationItem, AirQualityData } from '@/shared/types';

// Mock AuthContext
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      full_name: 'Aarav Sharma',
      email: 'aarav@pavitraair.org',
      profile: {
        city: 'Ahmedabad',
        state: 'Gujarat',
        latitude: 23.0225,
        longitude: 72.5714,
        household_size: 3,
        onboarding_completed: true,
      },
      household: {
        children_count: 1,
        teenagers_count: 0,
        adults_count: 2,
        elderly_count: 0,
        total_count: 3,
      },
      lifestyle: {
        occupation: 'Working professional',
        transportation_method: 'Two-wheeler',
        commute_distance: '10–20 km',
        commute_time: 'Morning rush (7–10 AM)',
        has_air_purifier: true,
        sustainability_interests: ['Clean energy'],
        environmental_concerns: ['Smog'],
      },
    },
    token: 'mock-jwt-token',
    isAuthenticated: true,
  }),
}));

const MOCK_RECS: RecommendationItem[] = [
  {
    id: 'rec_commute_open',
    title: 'Wear protective N95 mask during two-wheeler commute',
    description: 'Elevated fine particulates along arterial roads increase roadside exposure.',
    category: 'transportation',
    priority: 'high',
    action: 'Wear a well-fitted certified N95 respirator during your morning transit.',
    reason: 'Two-wheelers offer no cabin filtration against diesel exhaust.',
    personalization: 'You commute via Two-wheeler during the morning rush.',
    environmental_context: 'US AQI 168 (Unhealthy), PM2.5: 88.0 µg/m³.',
    difficulty: 'easy',
    expected_benefit: 'Reduces direct inhalation of roadside particulates.',
    time_period: 'Morning rush (7–10 AM)',
  },
  {
    id: 'rec_vulnerable_child',
    title: 'Keep morning windows sealed for children',
    description: 'Children breathe more air per kilogram of body weight.',
    category: 'vulnerable_care',
    priority: 'high',
    action: 'Keep bedroom windows shut before 11:00 AM.',
    reason: 'Morning smog inversions concentrate particulate near ground level.',
    personalization: 'Your household includes 1 young child.',
    environmental_context: 'US AQI 168 (Unhealthy).',
    difficulty: 'easy',
    expected_benefit: 'Protects developing alveolar tissues from inflammation.',
    time_period: 'Morning hours',
  },
  {
    id: 'rec_purifier_hepa',
    title: 'Run HEPA purifier in bedroom on medium speed',
    description: 'Maintain clean indoor air volume during high outdoor pollution.',
    category: 'indoor_air_quality',
    priority: 'medium',
    action: 'Switch your air purifier to medium/high mode in occupied rooms.',
    reason: 'Mechanical filtration removes up to 99.97% of airborne PM2.5.',
    personalization: 'You have an active air purifier at home.',
    environmental_context: 'US AQI 168.',
    difficulty: 'easy',
    expected_benefit: 'Lowers indoor PM2.5 below 15 µg/m³.',
    time_period: 'All day',
  },
];

const MOCK_LOCATION: LocationItem = {
  name: 'Ahmedabad',
  state: 'Gujarat',
  country: 'India',
  latitude: 23.0225,
  longitude: 72.5714,
  display_name: 'Ahmedabad, Gujarat, India',
};

const MOCK_AQI_DATA: AirQualityData = {
  location: 'Ahmedabad',
  latitude: 23.0225,
  longitude: 72.5714,
  aqi: 168,
  aqi_system: 'US AQI (EPA Breakpoints)',
  aqi_system_disclaimer: 'Calculated using US EPA breakpoints.',
  category: 'Unhealthy',
  pm25: 88.0,
  pm10: 142.0,
  temperature: 28.5,
  humidity: 52,
  wind_speed: 6.2,
  recorded_at: '2026-11-19T08:00:00Z',
  is_demo: false,
  data_source: 'Open-Meteo',
  data_type: 'Model Forecast',
  attribution: 'Open-Meteo CC BY 4.0',
};

describe('Personalized Recommendations Section', () => {
  it('renders priority badges, categories, and personalization rationales', () => {
    render(
      <RecommendationsSection
        recommendations={MOCK_RECS}
        generationSource="rule_based_fallback"
        aiSummary="Air quality in Ahmedabad is currently Unhealthy (US AQI 168)."
      />
    );

    // Title and AI Summary
    expect(screen.getByText('Personalized Recommendations')).toBeInTheDocument();
    expect(
      screen.getByText('Air quality in Ahmedabad is currently Unhealthy (US AQI 168).')
    ).toBeInTheDocument();

    // Source badge
    expect(screen.getByText('Rule-based')).toBeInTheDocument();

    // High Priority badge
    const highBadges = screen.getAllByText('High Priority');
    expect(highBadges.length).toBeGreaterThanOrEqual(1);

    // Category labels
    expect(screen.getByText('Commute & Mobility')).toBeInTheDocument();
    expect(screen.getByText('Family & Vulnerable Care')).toBeInTheDocument();

    // Titles
    expect(
      screen.getByText('Wear protective N95 mask during two-wheeler commute')
    ).toBeInTheDocument();
    expect(screen.getByText('Keep morning windows sealed for children')).toBeInTheDocument();

    // Personalization rationale
    expect(
      screen.getByText('You commute via Two-wheeler during the morning rush.')
    ).toBeInTheDocument();
    expect(screen.getByText('Your household includes 1 young child.')).toBeInTheDocument();

    // Expected benefits
    expect(
      screen.getByText(/Reduces direct inhalation of roadside particulates/i)
    ).toBeInTheDocument();

    // EPA standard notice
    expect(
      screen.getByText(/US EPA AQI breakpoints & Open-Meteo atmospheric model estimates/i)
    ).toBeInTheDocument();
  });

  it('renders AI-Generated badge when generationSource is gemini', () => {
    render(
      <RecommendationsSection
        recommendations={MOCK_RECS}
        generationSource="gemini"
        aiSummary="Gemini AI has analyzed local smog patterns for Ahmedabad."
      />
    );

    expect(screen.getByText('AI (Gemini)')).toBeInTheDocument();
    expect(
      screen.getByText('Gemini AI Personalized Insight')
    ).toBeInTheDocument();
  });

  it('triggers onRefresh when the refresh button is clicked', () => {
    const handleRefresh = vi.fn();
    render(
      <RecommendationsSection
        recommendations={MOCK_RECS}
        onRefresh={handleRefresh}
        isRefreshing={false}
      />
    );

    const refreshBtn = screen.getByRole('button', { name: /Refresh AI/i });
    fireEvent.click(refreshBtn);
    expect(handleRefresh).toHaveBeenCalledTimes(1);
  });
});

describe('Air Quality Assistant Chat', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders initial welcome greeting with location and AQI context', () => {
    render(
      <AirQualityChat
        location={MOCK_LOCATION}
        airQuality={MOCK_AQI_DATA}
      />
    );

    expect(screen.getByText('Air Quality & Lifestyle Assistant')).toBeInTheDocument();
    expect(screen.getByText(/Hello Aarav! I am your PavitraAir Intelligent Assistant/i)).toBeInTheDocument();
    expect(screen.getAllByText('Ahmedabad').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('168')).toBeInTheDocument();
    expect(screen.getByText('Unhealthy')).toBeInTheDocument();
  });

  it('sends message via quick prompt and displays assistant reply', async () => {
    const mockSendChatMessage = vi.spyOn(api, 'sendChatMessage').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        reply: 'Based on US AQI 168 in Ahmedabad, outdoor exercise is not recommended today. Consider home indoor workouts instead.',
        source: 'gemini',
        data_context: {},
      },
    });

    render(
      <AirQualityChat
        location={MOCK_LOCATION}
        airQuality={MOCK_AQI_DATA}
      />
    );

    const promptBtn = screen.getByText('Is it safe for outdoor exercise or jogging today?');
    fireEvent.click(promptBtn);

    // Should call API
    expect(mockSendChatMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Is it safe for outdoor exercise or jogging today?',
        location: 'Ahmedabad',
      })
    );

    // Should render response
    await waitFor(() => {
      expect(
        screen.getByText(/Based on US AQI 168 in Ahmedabad, outdoor exercise is not recommended today/i)
      ).toBeInTheDocument();
    });
  });

  it('allows typing a custom question and displays response', async () => {
    vi.spyOn(api, 'sendChatMessage').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        reply: 'For your two-wheeler commute, we strongly suggest wearing an N95 mask.',
        source: 'rule_based_fallback',
        data_context: {},
      },
    });

    render(
      <AirQualityChat
        location={MOCK_LOCATION}
        airQuality={MOCK_AQI_DATA}
      />
    );

    const input = screen.getByPlaceholderText(/Ask about outdoor safety/i);
    fireEvent.change(input, { target: { value: 'Should I wear a mask tomorrow?' } });

    const sendBtn = screen.getByRole('button', { name: /Send/i });
    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(
        screen.getByText('For your two-wheeler commute, we strongly suggest wearing an N95 mask.')
      ).toBeInTheDocument();
    });
  });

  it('resets conversation history when the clear button is clicked', () => {
    render(
      <AirQualityChat
        location={MOCK_LOCATION}
        airQuality={MOCK_AQI_DATA}
      />
    );

    const resetBtn = screen.getByTitle('Reset conversation');
    fireEvent.click(resetBtn);

    expect(screen.getByText(/Conversation reset/i)).toBeInTheDocument();
  });

  it('separates initial assistant welcome message from actual question responses', async () => {
    vi.spyOn(api, 'sendChatMessage').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        reply: 'To effectively reduce your daily exposure to pollution in Ahmedabad, prioritize respiratory shielding during transit.\n\n1. **Respiratory In-Transit Defense**\n   - **Action**: Wear a certified N95 respirator.\n   - **Why it matters**: Captures PM2.5 particles.\n   - **Personalization**: Tailored to your Two-wheeler commute.',
        source: 'rule_based_fallback',
        data_context: {},
      },
    });

    render(
      <AirQualityChat
        location={MOCK_LOCATION}
        airQuality={MOCK_AQI_DATA}
      />
    );

    // Initial welcome banner is labeled 'Assistant Introduction'
    expect(screen.getByText('Assistant Introduction')).toBeInTheDocument();

    // Ask question
    const input = screen.getByPlaceholderText(/Ask about outdoor safety/i);
    fireEvent.change(input, { target: { value: 'How can I reduce my exposure to pollution?' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    // Upon answer, question response is labeled 'PavitraAir Environmental Advisor'
    await waitFor(() => {
      expect(screen.getByText('PavitraAir Environmental Advisor')).toBeInTheDocument();
      expect(screen.getByText(/To effectively reduce your daily exposure to pollution in Ahmedabad/i)).toBeInTheDocument();
      expect(screen.getByText(/Wear a certified N95 respirator/i)).toBeInTheDocument();
    });
  });

  it('renders structured category recommendations for indoor air filtration', async () => {
    vi.spyOn(api, 'sendChatMessage').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        reply: 'Improving indoor air quality requires three coordinated actions: controlling internal combustion and running HEPA filtration.\n\n1. **Continuous Purifier Duty Cycles**\n   - **Action**: Run HEPA purifier on medium speed.\n   - **Why it matters**: Extracts fine particulate continuously.\n   - **Personalization**: Tailored to your active air purifier.',
        source: 'rule_based_fallback',
        data_context: {},
      },
    });

    render(
      <AirQualityChat
        location={MOCK_LOCATION}
        airQuality={MOCK_AQI_DATA}
      />
    );

    const input = screen.getByPlaceholderText(/Ask about outdoor safety/i);
    fireEvent.change(input, { target: { value: 'How do I optimize indoor air quality?' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    await waitFor(() => {
      expect(screen.getByText(/Improving indoor air quality requires three coordinated actions/i)).toBeInTheDocument();
      expect(screen.getByText(/Run HEPA purifier on medium speed/i)).toBeInTheDocument();
    });
  });

  it('handles naturally phrased questions and excludes welcome greeting from history payload', async () => {
    const sendSpy = vi.spyOn(api, 'sendChatMessage').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        reply: 'To mitigate roadside exposure from your window facing a busy corridor, seal window perimeter gaps with weatherstripping tape.',
        source: 'rule_based_fallback',
        data_context: {},
      },
    });

    render(
      <AirQualityChat
        location={MOCK_LOCATION}
        airQuality={MOCK_AQI_DATA}
      />
    );

    const input = screen.getByPlaceholderText(/Ask about outdoor safety/i);
    fireEvent.change(input, { target: { value: 'My room faces a busy road. What can I do?' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/To mitigate roadside exposure from your window facing a busy corridor/i)
      ).toBeInTheDocument();
    });

    // Verify history did NOT include the welcome greeting
    expect(sendSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'My room faces a busy road. What can I do?',
        history: [], // welcome was filtered out!
      })
    );
  });

  it('preserves multi-turn conversation context across follow-up queries', async () => {
    const sendSpy = vi.spyOn(api, 'sendChatMessage')
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        data: {
          reply: 'You can use mechanical HEPA air filtration to reduce indoor particulate levels.',
          source: 'gemini_flash',
          data_context: {},
        },
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        data: {
          reply: 'If you do not have an air purifier, use wet mopping to prevent dust resuspension and close windows during peak traffic.',
          source: 'gemini_flash',
          data_context: {},
        },
      });

    render(
      <AirQualityChat
        location={MOCK_LOCATION}
        airQuality={MOCK_AQI_DATA}
      />
    );

    const input = screen.getByPlaceholderText(/Ask about outdoor safety/i);
    const sendBtn = screen.getByRole('button', { name: /Send/i });

    // Turn 1
    fireEvent.change(input, { target: { value: 'How can I improve indoor air quality?' } });
    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/You can use mechanical HEPA air filtration/i)
      ).toBeInTheDocument();
    });

    // Turn 2
    fireEvent.change(input, { target: { value: "What if I don't have an air purifier?" } });
    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/If you do not have an air purifier, use wet mopping/i)
      ).toBeInTheDocument();
    });

    // Check that second call sent the previous turn in history
    expect(sendSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: "What if I don't have an air purifier?",
        history: expect.arrayContaining([
          expect.objectContaining({ role: 'user', content: 'How can I improve indoor air quality?' }),
          expect.objectContaining({ role: 'model', content: 'You can use mechanical HEPA air filtration to reduce indoor particulate levels.' }),
        ]),
      })
    );
  });

  it('retries failed message with original text and excludes error bubbles from history', async () => {
    const sendSpy = vi.spyOn(api, 'sendChatMessage')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        data: {
          reply: 'Outdoor jogging is not advised right now due to AQI 168.',
          generation_source: 'rule_based_fallback',
          resolved_location: 'Ahmedabad',
          context_used: {},
          timestamp: new Date().toISOString(),
        },
      });

    render(
      <AirQualityChat
        location={MOCK_LOCATION}
        airQuality={MOCK_AQI_DATA}
      />
    );

    const input = screen.getByPlaceholderText(/Ask about outdoor safety/i);
    fireEvent.change(input, { target: { value: 'Is it safe for outdoor exercise or jogging today?' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText(/Outdoor jogging is not advised right now/i)).toBeInTheDocument();
    });

    expect(sendSpy).toHaveBeenCalledTimes(2);
    expect(sendSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: 'Is it safe for outdoor exercise or jogging today?',
      })
    );
  });
});

