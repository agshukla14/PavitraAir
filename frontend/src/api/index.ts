import { ApiTransport, API_BASE } from './client';
import { AuthApi } from './auth';
import { AirApi } from './air';
import { PlannerApi } from './planner';
import { IndoorApi } from './indoor';
import { SimulatorApi } from './simulator';
import { ImpactApi } from './impact';
import { CommunityApi } from './community';
import { ChatApi } from './chat';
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
  ImpactSummaryResponse,
  EmissionFactorItem,
  LogActionRequest,
  SustainabilityActionLog,
  SimulatorDefaultsResponse,
  SimulatorRunResponse,
  SimulatorScenarioRequest,
  CommunityOverviewResponse,
  CommunityChallengeItem,
  LogProgressRequest,
  LogProgressResponse,
} from '@/shared/types';

export class ApiClient extends ApiTransport {
  public auth: AuthApi;
  public air: AirApi;
  public planner: PlannerApi;
  public indoor: IndoorApi;
  public simulator: SimulatorApi;
  public impact: ImpactApi;
  public community: CommunityApi;
  public chat: ChatApi;

  constructor(baseUrl: string, isProd: boolean = import.meta.env.PROD) {
    super(baseUrl, isProd);
    this.auth = new AuthApi(this);
    this.air = new AirApi(this);
    this.planner = new PlannerApi(this);
    this.indoor = new IndoorApi(this);
    this.simulator = new SimulatorApi(this);
    this.impact = new ImpactApi(this);
    this.community = new CommunityApi(this);
    this.chat = new ChatApi(this);
  }

  // Air & Telemetry
  getCurrentAirQuality(params: { latitude: number; longitude: number; location?: string; demo?: boolean }): Promise<ApiResponse<AirQualityData>> {
    return this.air.getCurrentAirQuality(params);
  }
  getCurrentWeather(latitude: number, longitude: number): Promise<ApiResponse<WeatherData>> {
    return this.air.getCurrentWeather(latitude, longitude);
  }
  getAirQualityHistory(latitude: number, longitude: number, days: number = 7): Promise<ApiResponse<AirQualityHistoryData>> {
    return this.air.getAirQualityHistory(latitude, longitude, days);
  }
  getAirQualityForecast(latitude: number, longitude: number, days: number = 7): Promise<ApiResponse<AirQualityForecastData>> {
    return this.air.getAirQualityForecast(latitude, longitude, days);
  }
  searchLocations(query: string, limit: number = 5): Promise<ApiResponse<{ results: LocationItem[] }>> {
    return this.air.searchLocations(query, limit);
  }
  getDefaultLocations(): Promise<ApiResponse<LocationItem[]>> {
    return this.air.getDefaultLocations();
  }
  getHealth(): Promise<BackendHealth> {
    return this.air.getHealth();
  }

  // Auth & Profile
  register(data: { full_name: string; email: string; password: string }): Promise<ApiResponse<AuthResponse>> {
    return this.auth.register(data);
  }
  login(data: { email: string; password: string }): Promise<ApiResponse<AuthResponse>> {
    return this.auth.login(data);
  }
  logout(): Promise<ApiResponse<null>> {
    return this.auth.logout();
  }
  getCurrentUser(): Promise<ApiResponse<User>> {
    return this.auth.getCurrentUser();
  }
  getUserProfile(): Promise<ApiResponse<UserProfile>> {
    return this.auth.getUserProfile();
  }
  updateUserProfile(data: Parameters<AuthApi['updateUserProfile']>[0]): Promise<ApiResponse<User>> {
    return this.auth.updateUserProfile(data);
  }
  getOnboardingStatus(): Promise<ApiResponse<{ onboarding_completed: boolean; user: User }>> {
    return this.auth.getOnboardingStatus();
  }
  submitOnboarding(data: OnboardingPayload): Promise<ApiResponse<User>> {
    return this.auth.submitOnboarding(data);
  }
  updateOnboarding(data: OnboardingPayload): Promise<ApiResponse<User>> {
    return this.auth.updateOnboarding(data);
  }
  updateProfile(data: OnboardingPayload): Promise<ApiResponse<User>> {
    return this.auth.updateProfile(data);
  }
  getUserHousehold(): Promise<ApiResponse<HouseholdMember>> {
    return this.auth.getUserHousehold();
  }
  updateUserHousehold(data: Parameters<AuthApi['updateUserHousehold']>[0]): Promise<ApiResponse<HouseholdMember>> {
    return this.auth.updateUserHousehold(data);
  }
  getUserPreferences(): Promise<ApiResponse<LifestylePreference>> {
    return this.auth.getUserPreferences();
  }
  updateUserPreferences(data: Parameters<AuthApi['updateUserPreferences']>[0]): Promise<ApiResponse<LifestylePreference>> {
    return this.auth.updateUserPreferences(data);
  }

  // Planner
  getTodayActionPlan(params?: Parameters<PlannerApi['getTodayActionPlan']>[0]): Promise<ApiResponse<DailyActionPlan>> {
    return this.planner.getTodayActionPlan(params);
  }
  regenerateActionPlan(params?: Parameters<PlannerApi['regenerateActionPlan']>[0]): Promise<ApiResponse<DailyActionPlan>> {
    return this.planner.regenerateActionPlan(params);
  }
  updateActionItemStatus(itemId: number, isCompleted: boolean): Promise<ApiResponse<DailyActionPlan>> {
    return this.planner.updateActionItemStatus(itemId, isCompleted);
  }
  toggleActionItem(itemId: number, isCompleted: boolean): Promise<ApiResponse<DailyActionPlan>> {
    return this.planner.toggleActionItem(itemId, isCompleted);
  }

  // Indoor
  getIndoorGuidance(params?: Parameters<IndoorApi['getIndoorGuidance']>[0]): Promise<ApiResponse<IndoorGuidancePlan>> {
    return this.indoor.getIndoorGuidance(params);
  }
  refreshIndoorGuidance(params?: Parameters<IndoorApi['refreshIndoorGuidance']>[0]): Promise<ApiResponse<IndoorGuidancePlan>> {
    return this.indoor.refreshIndoorGuidance(params);
  }
  updateIndoorActionStatus(itemId: number, isCompleted: boolean): Promise<ApiResponse<IndoorGuidancePlan>> {
    return this.indoor.updateIndoorActionStatus(itemId, isCompleted);
  }
  toggleIndoorItem(itemId: number, isCompleted: boolean): Promise<ApiResponse<IndoorGuidancePlan>> {
    return this.indoor.toggleIndoorItem(itemId, isCompleted);
  }

  // Impact
  getImpactSummary(): Promise<ApiResponse<ImpactSummaryResponse>> {
    return this.impact.getImpactSummary();
  }
  getEmissionFactors(): Promise<ApiResponse<EmissionFactorItem[]>> {
    return this.impact.getEmissionFactors();
  }
  logSustainabilityAction(data: LogActionRequest): Promise<ApiResponse<SustainabilityActionLog>> {
    return this.impact.logSustainabilityAction(data);
  }
  logImpactAction(data: LogActionRequest): Promise<ApiResponse<SustainabilityActionLog>> {
    return this.impact.logImpactAction(data);
  }
  deleteSustainabilityAction(logId: number): Promise<ApiResponse<boolean>> {
    return this.impact.deleteSustainabilityAction(logId);
  }
  deleteImpactAction(logId: number): Promise<ApiResponse<boolean>> {
    return this.impact.deleteImpactAction(logId);
  }

  // Simulator
  getSimulatorDefaults(params?: Parameters<SimulatorApi['getSimulatorDefaults']>[0]): Promise<ApiResponse<SimulatorDefaultsResponse>> {
    return this.simulator.getSimulatorDefaults(params);
  }
  runSimulation(data: SimulatorScenarioRequest): Promise<ApiResponse<SimulatorRunResponse>> {
    return this.simulator.runSimulation(data);
  }

  // Community
  getCommunityOverview(): Promise<ApiResponse<CommunityOverviewResponse>> {
    return this.community.getCommunityOverview();
  }
  getCommunityChallenges(): Promise<ApiResponse<CommunityChallengeItem[]>> {
    return this.community.getCommunityChallenges();
  }
  joinCommunityChallenge(challengeId: number): Promise<ApiResponse<CommunityChallengeItem>> {
    return this.community.joinCommunityChallenge(challengeId);
  }
  logCommunityChallengeProgress(challengeId: number, increment: number = 1.0): Promise<ApiResponse<LogProgressResponse>> {
    return this.community.logCommunityChallengeProgress(challengeId, increment);
  }
  logCommunityProgress(challengeId: number, data?: LogProgressRequest): Promise<ApiResponse<LogProgressResponse>> {
    return this.community.logCommunityProgress(challengeId, data);
  }
  leaveCommunityChallenge(challengeId: number): Promise<ApiResponse<boolean>> {
    return this.community.leaveCommunityChallenge(challengeId);
  }

  // Chat & Recommendations
  getPersonalizedRecommendations(params?: Parameters<ChatApi['getPersonalizedRecommendations']>[0]): Promise<ApiResponse<PersonalizedRecommendationsResponse>> {
    return this.chat.getPersonalizedRecommendations(params);
  }
  getRecommendationHistory(limit: number = 10): Promise<ApiResponse<RecommendationHistoryItem[]>> {
    return this.chat.getRecommendationHistory(limit);
  }
  sendChatMessage(data: ChatRequest): Promise<ApiResponse<ChatResponse>> {
    return this.chat.sendChatMessage(data);
  }
  getRecommendationStatus(): Promise<ApiResponse<RecommendationProviderStatus>> {
    return this.chat.getRecommendationStatus();
  }
}

export const api = new ApiClient(API_BASE);
export * from './client';
export * from './auth';
export * from './air';
export * from './planner';
export * from './indoor';
export * from './simulator';
export * from './impact';
export * from './community';
export * from './chat';
