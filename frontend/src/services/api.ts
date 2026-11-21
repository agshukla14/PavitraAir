import {
  AirQualityData,
  AirQualityForecastData,
  AirQualityHistoryData,
  WeatherData,
  LocationItem,
  BackendHealth,
  ApiResponse,
  User,
  UserProfile,
  HouseholdMember,
  LifestylePreference,
  AuthResponse,
  OnboardingPayload,
  PersonalizedRecommendationsResponse,
  RecommendationHistoryItem,
  ChatRequest,
  ChatResponse,
  RecommendationProviderStatus,
  DailyActionPlan,
  IndoorGuidancePlan,
  EmissionFactorItem,
  ImpactSummaryResponse,
  LogActionRequest,
  SustainabilityActionLog,
  SimulatorDefaultsResponse,
  SimulatorRunResponse,
  SimulatorScenarioRequest,
  CommunityOverviewResponse,
  CommunityChallengeItem,
  LogProgressRequest,
  LogProgressResponse,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const TOKEN_STORAGE_KEY = 'pavitraair_token';

class ApiClient {
  private base: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.base = baseUrl;
    // Load persisted token from storage if available
    try {
      this.token = localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      this.token = null;
    }
  }

  public setToken(token: string | null) {
    this.token = token;
    try {
      if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch (e) {
      console.warn('Could not persist auth token:', e);
    }
  }

  public getToken(): string | null {
    if (!this.token) {
      try {
        this.token = localStorage.getItem(TOKEN_STORAGE_KEY);
      } catch {
        this.token = null;
      }
    }
    return this.token;
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${this.base}${endpoint}`;
    const token = this.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers as Record<string, string> || {}),
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        const message =
          errorBody.detail ||
          errorBody.message ||
          `API error: ${response.status} ${response.statusText}`;
        throw new Error(message);
      }

      return await response.json();
    } catch (err) {
      console.warn(`[ApiClient] Request to ${url} failed:`, err);
      throw err;
    }
  }

  /**
   * Check backend health and database connectivity
   */
  async getHealth(): Promise<BackendHealth> {
    try {
      return await this.request<BackendHealth>('/api/health');
    } catch (error) {
      return {
        status: 'offline',
        app_name: 'PavitraAir API',
        tagline: 'Breathe Pure. Live Better.',
        version: '3.0.0',
        environment: 'offline',
        database_connected: false,
        database_error: (error as Error).message || 'Backend server is not reachable.',
      };
    }
  }

  // ==========================================
  // Air Quality & Weather Telemetry (Phase 2)
  // ==========================================

  async getCurrentAirQuality(params: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<AirQualityData>> {
    const queryParts: string[] = [];
    if (params.latitude !== undefined && params.latitude !== null) {
      queryParts.push(`latitude=${params.latitude}`);
    }
    if (params.longitude !== undefined && params.longitude !== null) {
      queryParts.push(`longitude=${params.longitude}`);
    }
    if (params.location) {
      queryParts.push(`location=${encodeURIComponent(params.location)}`);
    }
    const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    return await this.request<ApiResponse<AirQualityData>>(`/api/air-quality/current${qs}`);
  }

  async getCurrentAqi(location: string): Promise<ApiResponse<AirQualityData>> {
    return this.getCurrentAirQuality({ location });
  }

  async getAirQualityForecast(
    latitude: number,
    longitude: number,
    forecastDays: number = 3
  ): Promise<ApiResponse<AirQualityForecastData>> {
    return await this.request<ApiResponse<AirQualityForecastData>>(
      `/api/air-quality/forecast?latitude=${latitude}&longitude=${longitude}&forecast_days=${forecastDays}`
    );
  }

  async getAirQualityHistory(
    latitude: number,
    longitude: number,
    pastDays: number = 7
  ): Promise<ApiResponse<AirQualityHistoryData>> {
    return await this.request<ApiResponse<AirQualityHistoryData>>(
      `/api/air-quality/history?latitude=${latitude}&longitude=${longitude}&past_days=${pastDays}`
    );
  }

  async getCurrentWeather(
    latitude: number,
    longitude: number
  ): Promise<ApiResponse<WeatherData>> {
    return await this.request<ApiResponse<WeatherData>>(
      `/api/weather/current?latitude=${latitude}&longitude=${longitude}`
    );
  }

  async searchLocations(
    query: string,
    count: number = 10
  ): Promise<ApiResponse<{ query: string; count: number; results: LocationItem[] }>> {
    const q = encodeURIComponent(query.trim());
    return await this.request<ApiResponse<{ query: string; count: number; results: LocationItem[] }>>(
      `/api/locations/search?query=${q}&count=${count}`
    );
  }

  async getDefaultLocations(): Promise<ApiResponse<LocationItem[]>> {
    return await this.request<ApiResponse<LocationItem[]>>('/api/locations/default');
  }

  // ==========================================
  // Authentication Endpoints (Phase 3)
  // ==========================================

  async register(data: {
    full_name: string;
    email: string;
    password: string;
  }): Promise<ApiResponse<AuthResponse>> {
    const res = await this.request<ApiResponse<AuthResponse>>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.data?.access_token) {
      this.setToken(res.data.access_token);
    }
    return res;
  }

  async login(data: {
    email: string;
    password: string;
  }): Promise<ApiResponse<AuthResponse>> {
    const res = await this.request<ApiResponse<AuthResponse>>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.data?.access_token) {
      this.setToken(res.data.access_token);
    }
    return res;
  }

  async logout(): Promise<ApiResponse<any>> {
    try {
      await this.request<ApiResponse<any>>('/api/auth/logout', { method: 'POST' });
    } catch {
      // Proceed even if network fails
    } finally {
      this.setToken(null);
    }
    return { success: true, message: 'Logged out successfully.', data: null };
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    return await this.request<ApiResponse<User>>('/api/auth/me');
  }

  // ==========================================
  // Profile, Onboarding & Preferences (Phase 3)
  // ==========================================

  async getUserProfile(): Promise<ApiResponse<UserProfile>> {
    return await this.request<ApiResponse<UserProfile>>('/api/users/profile');
  }

  async updateUserProfile(data: {
    full_name?: string;
    age_group?: string;
    city?: string;
    state?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
    household_size?: number;
  }): Promise<ApiResponse<User>> {
    return await this.request<ApiResponse<User>>('/api/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getOnboardingStatus(): Promise<
    ApiResponse<{ onboarding_completed: boolean; user: User }>
  > {
    return await this.request<
      ApiResponse<{ onboarding_completed: boolean; user: User }>
    >('/api/users/onboarding');
  }

  async submitOnboarding(data: OnboardingPayload): Promise<ApiResponse<User>> {
    return await this.request<ApiResponse<User>>('/api/users/onboarding', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateOnboarding(data: OnboardingPayload): Promise<ApiResponse<User>> {
    return await this.request<ApiResponse<User>>('/api/users/onboarding', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getUserHousehold(): Promise<ApiResponse<HouseholdMember>> {
    return await this.request<ApiResponse<HouseholdMember>>('/api/users/household');
  }

  async updateUserHousehold(data: {
    children_count: number;
    teenagers_count: number;
    adults_count: number;
    elderly_count: number;
  }): Promise<ApiResponse<HouseholdMember>> {
    return await this.request<ApiResponse<HouseholdMember>>('/api/users/household', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getUserPreferences(): Promise<ApiResponse<LifestylePreference>> {
    return await this.request<ApiResponse<LifestylePreference>>('/api/users/preferences');
  }

  async updateUserPreferences(data: {
    occupation?: string;
    transportation_method?: string;
    commute_distance?: string;
    outdoor_time?: string;
    exercise_frequency?: string;
    commute_time?: string;
    work_environment?: string;
    has_air_purifier?: boolean;
    sustainability_interests?: string[];
    environmental_concerns?: string[];
  }): Promise<ApiResponse<LifestylePreference>> {
    return await this.request<ApiResponse<LifestylePreference>>('/api/users/preferences', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // ==========================================
  // Phase 4: Personalized Recommendations & GenAI
  // ==========================================

  async getPersonalizedRecommendations(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<PersonalizedRecommendationsResponse>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) {
      q.append('latitude', String(params.latitude));
    }
    if (params?.longitude !== undefined && params?.longitude !== null) {
      q.append('longitude', String(params.longitude));
    }
    if (params?.location) {
      q.append('location', params.location);
    }
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.request<ApiResponse<PersonalizedRecommendationsResponse>>(
      `/api/recommendations/personalized${queryStr}`
    );
  }

  async getRecommendationHistory(
    limit: number = 10
  ): Promise<ApiResponse<RecommendationHistoryItem[]>> {
    return await this.request<ApiResponse<RecommendationHistoryItem[]>>(
      `/api/recommendations/history?limit=${limit}`
    );
  }

  async sendChatMessage(
    data: ChatRequest
  ): Promise<ApiResponse<ChatResponse>> {
    return await this.request<ApiResponse<ChatResponse>>(
      '/api/recommendations/chat',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  }

  async getRecommendationStatus(): Promise<ApiResponse<RecommendationProviderStatus>> {
    return await this.request<ApiResponse<RecommendationProviderStatus>>(
      '/api/recommendations/status'
    );
  }

  // ==========================================
  // Phase 5: Daily Action Planner
  // ==========================================

  async getTodayActionPlan(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<DailyActionPlan>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) {
      q.append('latitude', String(params.latitude));
    }
    if (params?.longitude !== undefined && params?.longitude !== null) {
      q.append('longitude', String(params.longitude));
    }
    if (params?.location) {
      q.append('location', params.location);
    }
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.request<ApiResponse<DailyActionPlan>>(`/api/planner/today${queryStr}`);
  }

  async regenerateActionPlan(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<DailyActionPlan>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) {
      q.append('latitude', String(params.latitude));
    }
    if (params?.longitude !== undefined && params?.longitude !== null) {
      q.append('longitude', String(params.longitude));
    }
    if (params?.location) {
      q.append('location', params.location);
    }
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.request<ApiResponse<DailyActionPlan>>(`/api/planner/generate${queryStr}`, {
      method: 'POST',
      body: JSON.stringify(params || {}),
    });
  }

  async toggleActionItem(
    itemId: number,
    isCompleted: boolean
  ): Promise<ApiResponse<DailyActionPlan>> {
    return await this.request<ApiResponse<DailyActionPlan>>(`/api/planner/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_completed: isCompleted }),
    });
  }

  // ==========================================
  // Phase 6: Indoor Air Quality Optimizer
  // ==========================================

  async getIndoorGuidance(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<IndoorGuidancePlan>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) {
      q.append('latitude', String(params.latitude));
    }
    if (params?.longitude !== undefined && params?.longitude !== null) {
      q.append('longitude', String(params.longitude));
    }
    if (params?.location) {
      q.append('location', params.location);
    }
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.request<ApiResponse<IndoorGuidancePlan>>(`/api/indoor/guidance${queryStr}`);
  }

  async refreshIndoorGuidance(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<IndoorGuidancePlan>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) {
      q.append('latitude', String(params.latitude));
    }
    if (params?.longitude !== undefined && params?.longitude !== null) {
      q.append('longitude', String(params.longitude));
    }
    if (params?.location) {
      q.append('location', params.location);
    }
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.request<ApiResponse<IndoorGuidancePlan>>(`/api/indoor/refresh${queryStr}`, {
      method: 'POST',
      body: JSON.stringify(params || {}),
    });
  }

  async toggleIndoorItem(
    itemId: number,
    isCompleted: boolean
  ): Promise<ApiResponse<IndoorGuidancePlan>> {
    return await this.request<ApiResponse<IndoorGuidancePlan>>(`/api/indoor/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_completed: isCompleted }),
    });
  }

  // ==========================================
  // Phase 7: Environmental Impact Calculator
  // ==========================================

  async getImpactSummary(): Promise<ApiResponse<ImpactSummaryResponse>> {
    return await this.request<ApiResponse<ImpactSummaryResponse>>('/api/impact/summary');
  }

  async getEmissionFactors(): Promise<ApiResponse<EmissionFactorItem[]>> {
    return await this.request<ApiResponse<EmissionFactorItem[]>>('/api/impact/factors');
  }

  async logSustainabilityAction(
    data: LogActionRequest
  ): Promise<ApiResponse<SustainabilityActionLog>> {
    return await this.request<ApiResponse<SustainabilityActionLog>>('/api/impact/log', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteSustainabilityAction(logId: number): Promise<ApiResponse<boolean>> {
    return await this.request<ApiResponse<boolean>>(`/api/impact/log/${logId}`, {
      method: 'DELETE',
    });
  }

  // ==========================================
  // Phase 8: What-If Simulator
  // ==========================================

  async getSimulatorDefaults(params?: {
    location?: string;
    latitude?: number;
    longitude?: number;
  }): Promise<ApiResponse<SimulatorDefaultsResponse>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) {
      q.append('latitude', String(params.latitude));
    }
    if (params?.longitude !== undefined && params?.longitude !== null) {
      q.append('longitude', String(params.longitude));
    }
    if (params?.location) {
      q.append('location', params.location);
    }
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.request<ApiResponse<SimulatorDefaultsResponse>>(`/api/simulator/defaults${queryStr}`);
  }

  async runSimulation(
    data: SimulatorScenarioRequest
  ): Promise<ApiResponse<SimulatorRunResponse>> {
    return await this.request<ApiResponse<SimulatorRunResponse>>('/api/simulator/run', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ==========================================
  // Phase 9: Community Challenges & Leaderboard
  // ==========================================

  async getCommunityOverview(): Promise<ApiResponse<CommunityOverviewResponse>> {
    return await this.request<ApiResponse<CommunityOverviewResponse>>('/api/community/overview');
  }

  async getCommunityChallenges(): Promise<ApiResponse<CommunityChallengeItem[]>> {
    return await this.request<ApiResponse<CommunityChallengeItem[]>>('/api/community/challenges');
  }

  async joinCommunityChallenge(challengeId: number): Promise<ApiResponse<CommunityChallengeItem>> {
    return await this.request<ApiResponse<CommunityChallengeItem>>(`/api/community/challenges/${challengeId}/join`, {
      method: 'POST',
    });
  }

  async logCommunityProgress(
    challengeId: number,
    data: LogProgressRequest = { increment: 1.0 }
  ): Promise<ApiResponse<LogProgressResponse>> {
    return await this.request<ApiResponse<LogProgressResponse>>(`/api/community/challenges/${challengeId}/progress`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async leaveCommunityChallenge(challengeId: number): Promise<ApiResponse<boolean>> {
    return await this.request<ApiResponse<boolean>>(`/api/community/challenges/${challengeId}/leave`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiClient(API_BASE);
