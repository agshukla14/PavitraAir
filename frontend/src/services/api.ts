import {
  AirQualityData,
  AirQualityForecastData,
  AirQualityHistoryData,
  WeatherData,
  LocationItem,
  BackendHealth,
  ApiResponse,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

class ApiClient {
  private base: string;

  constructor(baseUrl: string) {
    this.base = baseUrl;
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${this.base}${endpoint}`;
    try {
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(options?.headers || {}),
        },
        ...options,
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.detail || errorBody.message || `API error: ${response.status} ${response.statusText}`);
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
        version: '2.0.0',
        environment: 'offline',
        database_connected: false,
        database_error: (error as Error).message || 'Backend server is not reachable.',
      };
    }
  }

  /**
   * Fetch current real-time air quality metrics from Open-Meteo
   */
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

  /**
   * Backward-compatible helper for Phase 1
   */
  async getCurrentAqi(location: string): Promise<ApiResponse<AirQualityData>> {
    return this.getCurrentAirQuality({ location });
  }

  /**
   * Fetch hourly air quality forecast up to 5 days
   */
  async getAirQualityForecast(
    latitude: number,
    longitude: number,
    forecastDays: number = 3
  ): Promise<ApiResponse<AirQualityForecastData>> {
    return await this.request<ApiResponse<AirQualityForecastData>>(
      `/api/air-quality/forecast?latitude=${latitude}&longitude=${longitude}&forecast_days=${forecastDays}`
    );
  }

  /**
   * Fetch historical air quality trends (past N days)
   */
  async getAirQualityHistory(
    latitude: number,
    longitude: number,
    pastDays: number = 7
  ): Promise<ApiResponse<AirQualityHistoryData>> {
    return await this.request<ApiResponse<AirQualityHistoryData>>(
      `/api/air-quality/history?latitude=${latitude}&longitude=${longitude}&past_days=${pastDays}`
    );
  }

  /**
   * Fetch current weather metrics (temperature, humidity, wind, conditions)
   */
  async getCurrentWeather(
    latitude: number,
    longitude: number
  ): Promise<ApiResponse<WeatherData>> {
    return await this.request<ApiResponse<WeatherData>>(
      `/api/weather/current?latitude=${latitude}&longitude=${longitude}`
    );
  }

  /**
   * Search locations using Open-Meteo Geocoding
   */
  async searchLocations(
    query: string,
    count: number = 10
  ): Promise<ApiResponse<{ query: string; count: number; results: LocationItem[] }>> {
    const q = encodeURIComponent(query.trim());
    return await this.request<ApiResponse<{ query: string; count: number; results: LocationItem[] }>>(
      `/api/locations/search?query=${q}&count=${count}`
    );
  }

  /**
   * Get default curated Indian urban stations
   */
  async getDefaultLocations(): Promise<ApiResponse<LocationItem[]>> {
    return await this.request<ApiResponse<LocationItem[]>>('/api/locations/default');
  }

  /**
   * Phase 1 Auth endpoints (retained)
   */
  async register(data: { full_name: string; email: string; password: string }) {
    return await this.request<ApiResponse<any>>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async login(data: { email: string; password: string }) {
    return await this.request<ApiResponse<any>>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export const api = new ApiClient(API_BASE);
