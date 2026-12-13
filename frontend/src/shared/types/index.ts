export type AqiCategory =
  | 'Good'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous'
  | 'Data Unavailable';

export interface LocationItem {
  name: string;
  state?: string;
  country?: string;
  country_code?: string;
  latitude: number;
  longitude: number;
  display_name: string;
}

export interface CategoryMeta {
  category: string;
  level: number;
  color: string;
  text_color: string;
  bg_color: string;
  border_color: string;
  alert: string;
  health_message: string;
  action_advice: string;
}

export interface HourlyForecastPoint {
  time: string;
  us_aqi?: number | null;
  category?: string;
  color?: string;
  pm25?: number | null;
  pm10?: number | null;
}

export interface CaqmGrapStage {
  stage: number;
  stage_name: string;
  category: string;
  is_active: boolean;
  title: string;
  summary: string;
  key_restrictions?: string[];
  advisory_for_citizens?: string[];
}

export interface DiurnalSmogWindowItem {
  window: string;
  risk_level: string;
  phenomenon: string;
  avg_metric?: number | null;
  description: string;
}

export interface DiurnalSmogWindows {
  morning_inversion_window?: DiurnalSmogWindowItem;
  safest_exercise_window?: DiurnalSmogWindowItem;
  evening_peak_window?: DiurnalSmogWindowItem;
  school_commute_advisory?: DiurnalSmogWindowItem;
}

export interface AirQualityData {
  location: string;
  latitude: number;
  longitude: number;
  aqi: number;
  aqi_system: string;
  aqi_system_disclaimer: string;
  cpcb_aqi?: number | null;
  cpcb_meta?: {
    cpcb_aqi?: number | null;
    category?: string;
    color?: string;
    health_statement?: string;
    prominent_pollutant?: string;
    sub_indices?: {
      pm25?: number | null;
      pm10?: number | null;
    };
  } | null;
  caqm_grap?: CaqmGrapStage | null;
  diurnal_windows?: DiurnalSmogWindows | null;
  category: AqiCategory;
  category_meta?: CategoryMeta;
  pm25: number;
  pm10: number;
  co?: number | null;
  no2?: number | null;
  so2?: number | null;
  ozone?: number | null;
  temperature?: number | null;
  apparent_temperature?: number | null;
  humidity?: number | null;
  wind_speed?: number | null;
  windSpeed?: number | null;
  wind_direction?: number | null;
  wind_compass?: string | null;
  weather_description?: string | null;
  recorded_at: string;
  recordedAt?: string;
  insight?: string;
  hourly_forecast?: HourlyForecastPoint[];
  is_demo: boolean;
  data_source: string;
  data_type: string;
  attribution: string;
}

export interface WeatherData {
  latitude: number;
  longitude: number;
  temperature?: number | null;
  apparent_temperature?: number | null;
  humidity?: number | null;
  wind_speed?: number | null;
  wind_direction?: number | null;
  wind_compass?: string | null;
  weather_code?: number | null;
  weather_description: string;
  weather_icon: string;
  recorded_at: string;
  data_source: string;
  data_type: string;
}

export interface HourlyWeatherPoint {
  time: string;
  temperature?: number | null;
  humidity?: number | null;
  wind_speed?: number | null;
  wind_direction?: number | null;
  wind_compass?: string | null;
  weather_code?: number | null;
  weather_description?: string;
}

export interface AirQualityForecastData {
  latitude: number;
  longitude: number;
  forecast_days: number;
  hourly: HourlyForecastPoint[];
  aqi_system: string;
  data_source: string;
  data_type: string;
}

export interface AirQualityHistoryData {
  latitude: number;
  longitude: number;
  past_days: number;
  hourly: HourlyForecastPoint[];
  aqi_system: string;
  data_source: string;
  data_type: string;
}

export interface Recommendation {
  id: string;
  type: 'outdoor' | 'transport' | 'indoor';
  title: string;
  description: string;
  badge: string;
  impactTag?: string;
  iconName: 'Activity' | 'Bus' | 'Home' | 'Wind' | 'ShieldCheck';
}

export interface CleanAirGoal {
  id: string;
  title: string;
  completed: boolean;
  category: string;
}

export interface WeeklyAqiPoint {
  day: string;
  time?: string;
  aqi: number;
  pm25: number;
  pm10: number;
  category: string;
  isForecast?: boolean;
  isDemo?: boolean;
}

export interface BackendHealth {
  status: 'healthy' | 'degraded' | 'offline';
  app_name?: string;
  tagline?: string;
  version?: string;
  environment?: string;
  database_connected?: boolean;
  database_error?: string | null;
  timestamp?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

// ==========================================
// User Profiling, Auth & Onboarding
// ==========================================

export type AgeGroup =
  | 'Below 12'
  | '12–17'
  | '18–35'
  | '36–60'
  | 'Above 60';

export type OccupationType =
  | 'Student'
  | 'Working professional'
  | 'Work from home'
  | 'Homemaker'
  | 'Other';

export type TransportationMethod =
  | 'Two-wheeler'
  | 'Car'
  | 'Public transportation'
  | 'Walking'
  | 'Cycling'
  | 'Other';

export type CommuteDistance =
  | 'Below 5 km'
  | '5–10 km'
  | '10–20 km'
  | 'Above 20 km';

export interface UserProfile {
  id: number;
  user_id: number;
  age_group?: AgeGroup | string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  household_size?: number | null;
  onboarding_completed: boolean;
  location?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface HouseholdMember {
  id?: number;
  user_id?: number;
  children_count: number;
  teenagers_count: number;
  adults_count: number;
  elderly_count: number;
  total_count: number;
}

export interface LifestylePreference {
  id?: number;
  user_id?: number;
  occupation?: OccupationType | string | null;
  transportation_method?: TransportationMethod | string | null;
  commute_distance?: CommuteDistance | string | null;
  outdoor_time?: string | null;
  exercise_frequency?: string | null;
  commute_time?: string | null;
  work_environment?: 'Indoor' | 'Outdoor' | 'Mixed' | string | null;
  has_air_purifier: boolean;
  sustainability_interests: string[];
  environmental_concerns: string[];
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  is_active?: boolean;
  created_at?: string;
  role?: string;
  onboarding_completed?: boolean;
  profile?: UserProfile | null;
  household?: HouseholdMember | null;
  lifestyle?: LifestylePreference | null;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface OnboardingPayload {
  basic_info: {
    full_name?: string;
    age_group: string;
    city: string;
    state?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
    household_size: number;
  };
  household: {
    children_count: number;
    teenagers_count: number;
    adults_count: number;
    elderly_count: number;
  };
  lifestyle: {
    occupation: string;
    transportation_method: string;
    commute_distance: string;
    outdoor_time?: string;
    exercise_frequency?: string;
    commute_time?: string;
  };
  environmental: {
    work_environment?: string;
    has_air_purifier: boolean;
    sustainability_interests: string[];
    environmental_concerns: string[];
  };
}

// ==========================================
// Recommendation Engine Types
// ==========================================

export type RecommendationPriority = 'high' | 'medium' | 'low';
export type RecommendationCategory =
  | 'transportation'
  | 'indoor_air_quality'
  | 'outdoor_safety'
  | 'daily_lifestyle'
  | 'vulnerable_care'
  | 'sustainable_living'
  | string;

export interface RecommendationItem {
  id: string;
  title: string;
  description: string;
  category: RecommendationCategory;
  priority: RecommendationPriority;
  action: string;
  reason: string;
  personalization: string;
  environmental_context: string;
  difficulty: 'easy' | 'moderate' | 'challenging' | string;
  expected_benefit: string;
  time_period: string;
}

export interface RecommendationDataContext {
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  aqi: number;
  aqi_category: string;
  pm25: number;
  pm10: number;
  aqi_source: string;
  aqi_standard: string;
  weather_description?: string | null;
  temperature?: number | null;
  humidity?: number | null;
  wind_speed?: number | null;
  wind_compass?: string | null;
  generated_at: string;
}

export interface PersonalizedRecommendationsResponse {
  summary: string;
  overall_status: 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'hazardous';
  recommendations: RecommendationItem[];
  generation_source: 'gemini' | 'rule_based_fallback' | string;
  data_context: RecommendationDataContext;
  limitations: string[];
}

export interface RecommendationHistoryItem {
  id: number;
  user_id: number;
  summary: string;
  recommendations: RecommendationItem[];
  generation_source: string;
  environmental_context: Record<string, unknown>;
  created_at: string;
}

export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant' | 'model';
  content: string;
  timestamp?: string;
  source?: 'gemini' | 'rule_based_fallback' | string;
  resolved_location?: string;
}

export interface ChatRequest {
  message: string;
  history?: Array<{ role: string; content: string }>;
  latitude?: number;
  longitude?: number;
  location?: string;
  language?: 'en' | 'hi' | 'gu' | string;
}

export interface ChatResponse {
  reply: string;
  generation_source?: string;
  source?: string;
  data_context?: Record<string, unknown>;
  context_used?: Record<string, unknown>;
  timestamp?: string;
  resolved_location?: string;
  resolution_mode?: string;
}

export interface RecommendationProviderStatus {
  provider: string;
  is_configured: boolean;
  model: string;
  fallback_available: boolean;
  aqi_standard: string;
}

// ==========================================
// Daily Action Planner Types
// ==========================================

export type ActionTimeSlot = 'morning' | 'afternoon' | 'evening';
export type ActionPriority = 'high' | 'medium' | 'low';

export interface DailyActionItem {
  id: number;
  plan_id: number;
  time_slot: ActionTimeSlot;
  title: string;
  description: string;
  category: string;
  priority: ActionPriority;
  action?: string | null;
  timing_reason?: string | null;
  is_completed: boolean;
  order_index: number;
}

export interface DailyActionPlan {
  id: number;
  user_id: number;
  plan_date: string;
  location_name: string;
  summary?: string | null;
  overall_status?: string | null;
  generation_source: 'gemini' | 'rule_based_fallback' | string;
  environmental_context: {
    location?: string;
    latitude?: number;
    longitude?: number;
    aqi?: number;
    aqi_category?: string;
    pm25?: number;
    pm10?: number;
    temperature?: number;
    humidity?: number;
    wind_speed?: number;
    wind_compass?: string;
    weather_description?: string;
    recorded_at?: string;
    [key: string]: unknown;
  };
  total_items: number;
  completed_items: number;
  completion_percentage: number;
  items: DailyActionItem[];
  created_at: string;
  updated_at: string;
}

// ==========================================
// Indoor Air Quality Optimizer Types
// ==========================================

export type IndoorZone = 'kitchen' | 'bedroom' | 'living_area' | 'cleaning';

export interface IndoorActionItem {
  id: number;
  plan_id: number;
  zone: IndoorZone;
  title: string;
  description: string;
  action?: string | null;
  rationale?: string | null;
  priority: 'high' | 'medium' | 'low';
  is_completed: boolean;
  order_index: number;
}

export interface IndoorGuidancePlan {
  id: number;
  user_id: number;
  plan_date: string;
  location_name: string;
  ventilation_status: string;
  ventilation_summary?: string | null;
  purifier_strategy_summary?: string | null;
  overall_status?: string | null;
  generation_source: 'gemini' | 'rule_based_fallback' | string;
  environmental_context: {
    location?: string;
    latitude?: number;
    longitude?: number;
    aqi?: number;
    aqi_category?: string;
    pm25?: number;
    pm10?: number;
    temperature?: number;
    humidity?: number;
    wind_speed?: number;
    wind_compass?: string;
    weather_description?: string;
    recorded_at?: string;
    [key: string]: unknown;
  };
  safety_disclosure: string;
  total_items: number;
  completed_items: number;
  completion_percentage: number;
  items: IndoorActionItem[];
  created_at: string;
  updated_at: string;
}

// ==========================================
// Environmental Impact Calculator Types
// ==========================================

export interface EmissionFactorItem {
  mode_key: string;
  display_name: string;
  factor_kg_co2_per_km: number;
  description: string;
}

export interface ModeComparisonItem {
  mode_key: string;
  display_name: string;
  category: string;
  factor_kg_co2_per_km: number;
  weekly_co2_kg: number;
  annual_co2_kg: number;
  potential_annual_savings_kg: number;
  is_user_baseline: boolean;
}

export interface UserBaselineFootprint {
  baseline_mode: string;
  baseline_display_name: string;
  one_way_km: number;
  weekly_km: number;
  weekly_co2_kg: number;
  monthly_co2_kg: number;
  annual_co2_kg: number;
}

export interface SustainabilityActionLog {
  id: number;
  user_id: number;
  action_type: string;
  title: string;
  baseline_mode: string;
  switched_mode: string;
  distance_km: number;
  co2_saved_kg: number;
  note?: string | null;
  logged_at: string;
  created_at: string;
}

export interface ImpactSummaryResponse {
  baseline: UserBaselineFootprint;
  mode_comparisons: ModeComparisonItem[];
  total_co2_saved_kg: number;
  total_distance_km: number;
  total_actions_logged: number;
  tree_seedlings_equivalent: number;
  recent_logs: SustainabilityActionLog[];
  methodology_disclosure: string;
  scientific_distinction_note: string;
}

export interface LogActionRequest {
  action_type?: string;
  title?: string;
  baseline_mode: string;
  switched_mode: string;
  distance_km: number;
  note?: string;
}

// ==========================================
// What-If Simulator Types
// ==========================================

export interface SimulatorScenarioRequest {
  baseline_mode: string;
  target_mode: string;
  one_way_distance_km: number;
  working_days_per_week: number;
  wfh_days_per_week: number;
  peak_traffic_avoidance: boolean;
  location_name?: string;
  latitude?: number;
  longitude?: number;
}

export interface CarbonOutcome {
  baseline_weekly_co2_kg: number;
  simulated_weekly_co2_kg: number;
  baseline_monthly_co2_kg: number;
  simulated_monthly_co2_kg: number;
  baseline_annual_co2_kg: number;
  simulated_annual_co2_kg: number;
  weekly_co2_saved_kg: number;
  annual_co2_saved_kg: number;
  percentage_co2_reduction: number;
  tree_seedlings_equivalent: number;
}

export interface CostOutcome {
  baseline_cost_per_km_inr: number;
  target_cost_per_km_inr: number;
  baseline_monthly_cost_inr: number;
  simulated_monthly_cost_inr: number;
  baseline_annual_cost_inr: number;
  simulated_annual_cost_inr: number;
  monthly_cost_savings_inr: number;
  annual_cost_savings_inr: number;
  percentage_cost_reduction: number;
  cost_disclaimer: string;
}

export interface ExposureOutcome {
  exposure_level: string;
  exposure_badge: string;
  exposure_title: string;
  exposure_warning: string;
  health_recommendation: string;
  peak_traffic_benefit?: string | null;
  current_city_aqi?: number | null;
  current_city_pm25?: number | null;
  current_aqi_category?: string | null;
  inhalation_factor_comparison: string;
}

export interface AssumptionItem {
  parameter: string;
  value: string;
  unit: string;
  basis: string;
}

export interface ScenarioPreset {
  id: string;
  title: string;
  description: string;
  target_mode: string;
  wfh_days_per_week: number;
  peak_traffic_avoidance: boolean;
  badge: string;
}

export interface SimulatorRunResponse {
  scenario_inputs: SimulatorScenarioRequest;
  baseline_display_name: string;
  target_display_name: string;
  in_office_days_per_week: number;
  baseline_weekly_km: number;
  simulated_weekly_km: number;
  carbon: CarbonOutcome;
  cost: CostOutcome;
  exposure: ExposureOutcome;
  assumptions: AssumptionItem[];
  methodology_notes: string;
  transition_advice: string;
  generation_source: string;
}

export interface SimulatorDefaultsResponse {
  baseline_mode: string;
  target_mode: string;
  one_way_distance_km: number;
  working_days_per_week: number;
  wfh_days_per_week: number;
  peak_traffic_avoidance: boolean;
  user_occupation?: string | null;
  user_city?: string | null;
  current_aqi?: number | null;
  current_pm25?: number | null;
  current_aqi_category?: string | null;
  presets: ScenarioPreset[];
  available_modes: Array<{
    mode_key: string;
    display_name: string;
    category: string;
    factor: number;
  }>;
}

// ==========================================
// Community Challenges & Leaderboard
// ==========================================

export interface UserParticipationItem {
  participation_id: number;
  progress_value: number;
  target_value: number;
  unit: string;
  progress_percentage: number;
  is_completed: boolean;
  co2_saved_kg: number;
  joined_at: string;
  completed_at?: string | null;
}

export interface CommunityChallengeItem {
  id: number;
  slug: string;
  title: string;
  description: string;
  category: 'transport' | 'indoor_air' | 'household' | 'emission_reduction' | string;
  target_value: number;
  unit: string;
  co2_impact_per_unit_kg: number;
  total_co2_potential_kg: number;
  duration_days: number;
  difficulty: 'easy' | 'medium' | 'hard' | string;
  is_active: boolean;
  participant_count: number;
  user_participation?: UserParticipationItem | null;
}

export interface CommunityCollectiveImpact {
  total_members: number;
  active_enrollments: number;
  total_completed_challenges: number;
  total_co2_saved_kg: number;
  tree_seedlings_equivalent: number;
  impact_disclaimer: string;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: number;
  display_name: string;
  completed_challenges: number;
  active_challenges: number;
  total_co2_saved_kg: number;
  is_current_user: boolean;
}

export interface CommunityOverviewResponse {
  collective_impact: CommunityCollectiveImpact;
  challenges: CommunityChallengeItem[];
  leaderboard: LeaderboardEntry[];
  current_user_rank?: number | null;
  privacy_assurance: string;
}

export interface LogProgressRequest {
  increment?: number;
}

export interface LogProgressResponse {
  challenge: CommunityChallengeItem;
  new_progress_value: number;
  is_completed: boolean;
  co2_saved_increment_kg: number;
}



