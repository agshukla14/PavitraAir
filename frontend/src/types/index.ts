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

export interface AirQualityData {
  location: string;
  latitude: number;
  longitude: number;
  aqi: number;
  aqi_system: string;
  aqi_system_disclaimer: string;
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
  message: string;
  data: T;
}

// ==========================================
// Phase 3: User Profiling, Auth & Onboarding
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
  is_active: boolean;
  created_at: string;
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
// Phase 4: GenAI Recommendation Engine Types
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
  environmental_context: Record<string, any>;
  created_at: string;
}

export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant' | 'model';
  content: string;
  timestamp?: string;
}

export interface ChatRequest {
  message: string;
  history?: Array<{ role: string; content: string }>;
  latitude?: number;
  longitude?: number;
  location?: string;
}

export interface ChatResponse {
  reply: string;
  source: string;
  data_context: Record<string, any>;
}

export interface RecommendationProviderStatus {
  provider: string;
  is_configured: boolean;
  model: string;
  fallback_available: boolean;
  aqi_standard: string;
}

