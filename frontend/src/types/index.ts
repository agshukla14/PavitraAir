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
