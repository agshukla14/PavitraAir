import { describe, it, expect, vi, beforeEach } from 'vitest';
import { api, ApiClient, isLocalBackendUrl, resolveApiBaseUrl } from '@/api';

describe('Comprehensive ApiClient & ApiModules Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const mockSuccess = (data: any = {}) => {
    return vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, message: 'OK', data }),
    } as any);
  };

  it('environmental and location endpoints dispatch correct requests', async () => {
    const fetchSpy = mockSuccess({ aqi: 150 });
    await api.getCurrentAirQuality({ latitude: 28.61, longitude: 77.2, location: 'Delhi', demo: true });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/air-quality/current?latitude=28.61&longitude=77.2&location=Delhi&demo=true'),
      expect.anything()
    );

    mockSuccess({ temp: 25 });
    await api.getCurrentWeather(28.61, 77.2);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/weather/current?latitude=28.61&longitude=77.2'),
      expect.anything()
    );

    mockSuccess({ history: [] });
    await api.getAirQualityHistory(28.61, 77.2, 5);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/air-quality/history?latitude=28.61&longitude=77.2&days=5'),
      expect.anything()
    );

    mockSuccess({ forecast: [] });
    await api.getAirQualityForecast(28.61, 77.2, 7);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/air-quality/forecast?latitude=28.61&longitude=77.2&days=7'),
      expect.anything()
    );

    mockSuccess({ results: [] });
    await api.searchLocations('Mumbai', 3);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/locations/search?q=Mumbai&limit=3'),
      expect.anything()
    );

    mockSuccess([]);
    await api.getDefaultLocations();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/locations/default'), expect.anything());

    mockSuccess({ status: 'healthy' });
    await api.getHealth();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/health'), expect.anything());
  });

  it('auth and user profile methods function correctly', async () => {
    const fetchSpy = mockSuccess({ access_token: 'fake_jwt_123' });
    const regRes = await api.register({ full_name: 'Test User', email: 'test@example.com', password: 'Password123!' });
    expect(regRes.data?.access_token).toBe('fake_jwt_123');
    expect(api.getToken()).toBe('fake_jwt_123');

    mockSuccess({ access_token: 'fake_jwt_456' });
    const loginRes = await api.login({ email: 'test@example.com', password: 'Password123!' });
    expect(loginRes.data?.access_token).toBe('fake_jwt_456');

    mockSuccess(null);
    await api.logout();
    expect(api.getToken()).toBeNull();

    mockSuccess({ id: 1, email: 'user@example.com' });
    await api.getCurrentUser();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/auth/me'), expect.anything());

    mockSuccess({ city: 'Delhi' });
    await api.getUserProfile();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/users/profile'), expect.anything());

    mockSuccess({ id: 1 });
    await api.updateUserProfile({ full_name: 'Updated Name', city: 'Noida' });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/users/profile'),
      expect.objectContaining({ method: 'PUT' })
    );

    mockSuccess({ onboarding_completed: true });
    await api.getOnboardingStatus();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/users/onboarding'), expect.anything());

    mockSuccess({ id: 1 });
    await api.submitOnboarding({} as any);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/users/onboarding'),
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess({ id: 1 });
    await api.updateOnboarding({} as any);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/users/onboarding'),
      expect.objectContaining({ method: 'PUT' })
    );

    mockSuccess({ children_count: 1 });
    await api.getUserHousehold();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/users/household'), expect.anything());

    mockSuccess({ children_count: 2 });
    await api.updateUserHousehold({ children_count: 2, teenagers_count: 0, adults_count: 2, elderly_count: 1 });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/users/household'),
      expect.objectContaining({ method: 'PUT' })
    );

    mockSuccess({ occupation: 'Engineer' });
    await api.getUserPreferences();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/users/preferences'), expect.anything());

    mockSuccess({ occupation: 'Designer' });
    await api.updateUserPreferences({ occupation: 'Designer' });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/users/preferences'),
      expect.objectContaining({ method: 'PUT' })
    );
  });

  it('recommendations, chat, planner, indoor, simulator, impact, and community modules execute properly', async () => {
    const fetchSpy = mockSuccess({ recommendations: [] });
    await api.getPersonalizedRecommendations({ latitude: 28.6, longitude: 77.2, location: 'Delhi' });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/recommendations/personalized?latitude=28.6&longitude=77.2&location=Delhi'),
      expect.anything()
    );

    mockSuccess([]);
    await api.getRecommendationHistory(5);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/recommendations/history?limit=5'),
      expect.anything()
    );

    mockSuccess({ reply: 'Advice' });
    await api.sendChatMessage({ message: 'Hello' });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/recommendations/chat'),
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess({ provider: 'gemini' });
    await api.getRecommendationStatus();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/recommendations/status'), expect.anything());

    // Planner
    mockSuccess({ items: [] });
    await api.getTodayActionPlan({ latitude: 28.6, longitude: 77.2, location: 'Delhi' });
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/planner/today'), expect.anything());

    mockSuccess({ items: [] });
    await api.regenerateActionPlan({ location: 'Delhi' });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/planner/generate'),
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess({});
    await api.toggleActionItem(99, true);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/planner/items/99'),
      expect.objectContaining({ method: 'PATCH' })
    );

    // Indoor
    mockSuccess({ items: [] });
    await api.getIndoorGuidance({ latitude: 28.6 });
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/indoor/guidance'), expect.anything());

    mockSuccess({ items: [] });
    await api.refreshIndoorGuidance({ location: 'Delhi' });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/indoor/refresh'),
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess({});
    await api.toggleIndoorItem(88, true);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/indoor/items/88'),
      expect.objectContaining({ method: 'PATCH' })
    );

    // Impact
    mockSuccess({ cumulative_co2_saved_kg: 10 });
    await api.getImpactSummary();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/impact/summary'), expect.anything());

    mockSuccess([]);
    await api.getEmissionFactors();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/impact/factors'), expect.anything());

    mockSuccess({ id: 1 });
    await api.logImpactAction({ action_type: 'transit_switch', distance_km: 10 } as any);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/impact/log'),
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess(true);
    await api.deleteImpactAction(101);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/impact/log/101'),
      expect.objectContaining({ method: 'DELETE' })
    );

    // Simulator
    mockSuccess({ presets: [] });
    await api.getSimulatorDefaults({ latitude: 28.6 });
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/simulator/defaults'), expect.anything());

    mockSuccess({ carbon: {} });
    await api.runSimulation({ baseline_mode: 'petrol_car', target_mode: 'metro_rail' } as any);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/simulator/run'),
      expect.objectContaining({ method: 'POST' })
    );

    // Community
    mockSuccess({ collective_metrics: {} });
    await api.getCommunityOverview();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/community/overview'), expect.anything());

    mockSuccess([]);
    await api.getCommunityChallenges();
    expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('/api/community/challenges'), expect.anything());

    mockSuccess({});
    await api.joinCommunityChallenge(5);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/community/challenges/5/join'),
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess({});
    await api.logCommunityChallengeProgress(5, 2.0);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/community/challenges/5/progress'),
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess({});
    await api.logCommunityProgress(5, { increment: 1.0 });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/community/challenges/5/progress'),
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess(true);
    await api.leaveCommunityChallenge(5);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/community/challenges/5/leave'),
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('resolves VITE_API_BASE_URL safely across dev and production environments', () => {
    expect(resolveApiBaseUrl('https://pavitraair.onrender.com/', true)).toBe('https://pavitraair.onrender.com');
    expect(resolveApiBaseUrl('  https://pavitraair.onrender.com///  ', true)).toBe('https://pavitraair.onrender.com');
    expect(resolveApiBaseUrl('', true)).toBe('');
    expect(resolveApiBaseUrl(undefined, true)).toBe('');

    // Local development allows localhost and 127.0.0.1
    expect(resolveApiBaseUrl('http://127.0.0.1:8000/', false)).toBe('http://127.0.0.1:8000');
    expect(resolveApiBaseUrl('http://localhost:8000', false)).toBe('http://localhost:8000');

    // Production builds must never accept or fall back to localhost / 127.0.0.1
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(resolveApiBaseUrl('http://127.0.0.1:8000', true)).toBe('');
    expect(resolveApiBaseUrl('http://localhost:8000', true)).toBe('');
    expect(errSpy).toHaveBeenCalledTimes(2);

    expect(isLocalBackendUrl('http://127.0.0.1:8000')).toBe(true);
    expect(isLocalBackendUrl('http://localhost:5173')).toBe(true);
    expect(isLocalBackendUrl('https://pavitraair.onrender.com')).toBe(false);
  });

  it('routes all production requests to VITE_API_BASE_URL preserving /api paths', async () => {
    const prodClient = new ApiClient('https://pavitraair.onrender.com/', true);
    const fetchSpy = mockSuccess({ status: 'healthy' });

    await prodClient.getHealth();
    expect(fetchSpy).toHaveBeenLastCalledWith(
      'https://pavitraair.onrender.com/api/health',
      expect.anything()
    );

    mockSuccess({ access_token: 'tok' });
    await prodClient.register({ full_name: 'A', email: 'a@example.com', password: 'Password123!' });
    expect(fetchSpy).toHaveBeenLastCalledWith(
      'https://pavitraair.onrender.com/api/auth/register',
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess({ access_token: 'tok2' });
    await prodClient.login({ email: 'a@example.com', password: 'Password123!' });
    expect(fetchSpy).toHaveBeenLastCalledWith(
      'https://pavitraair.onrender.com/api/auth/login',
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess({ id: 1 });
    await prodClient.getCurrentUser();
    expect(fetchSpy).toHaveBeenLastCalledWith(
      'https://pavitraair.onrender.com/api/auth/me',
      expect.anything()
    );

    mockSuccess({ id: 1 });
    await prodClient.submitOnboarding({} as any);
    expect(fetchSpy).toHaveBeenLastCalledWith(
      'https://pavitraair.onrender.com/api/users/onboarding',
      expect.objectContaining({ method: 'POST' })
    );

    mockSuccess({ aqi: 120 });
    await prodClient.getCurrentAirQuality({ latitude: 28.6, longitude: 77.2 });
    expect(fetchSpy).toHaveBeenLastCalledWith(
      'https://pavitraair.onrender.com/api/air-quality/current?latitude=28.6&longitude=77.2',
      expect.anything()
    );

    mockSuccess({ recommendations: [] });
    await prodClient.getPersonalizedRecommendations({ latitude: 28.6, longitude: 77.2 });
    expect(fetchSpy).toHaveBeenLastCalledWith(
      'https://pavitraair.onrender.com/api/recommendations/personalized?latitude=28.6&longitude=77.2',
      expect.anything()
    );

    mockSuccess({ reply: 'ok' });
    await prodClient.sendChatMessage({ message: 'hi' });
    expect(fetchSpy).toHaveBeenLastCalledWith(
      'https://pavitraair.onrender.com/api/recommendations/chat',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('blocks requests in production when configured with localhost or 127.0.0.1', async () => {
    const badProdClient = new ApiClient('http://127.0.0.1:8000', true);
    const fetchSpy = vi.spyOn(global, 'fetch');

    await expect(badProdClient.getHealth()).rejects.toThrow(/cannot point to localhost or 127\.0\.0\.1/i);
    await expect(badProdClient.refreshToken()).resolves.toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
