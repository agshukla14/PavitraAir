import {
  AirQualityData,
  AirQualityForecastData,
  AirQualityHistoryData,
  WeatherData,
  LocationItem,
  BackendHealth,
  ApiResponse,
} from '@/shared/types';
import { ApiTransport } from './client';

export class AirApi {
  constructor(private transport: ApiTransport) {}

  async getCurrentAirQuality(params: {
    latitude: number;
    longitude: number;
    location?: string;
    demo?: boolean;
  }): Promise<ApiResponse<AirQualityData>> {
    const q = new URLSearchParams({
      latitude: String(params.latitude),
      longitude: String(params.longitude),
    });
    if (params.location) q.append('location', params.location);
    if (params.demo) q.append('demo', 'true');
    return await this.transport.request<ApiResponse<AirQualityData>>(`/api/air-quality/current?${q.toString()}`);
  }

  async getCurrentWeather(latitude: number, longitude: number): Promise<ApiResponse<WeatherData>> {
    const q = new URLSearchParams({ latitude: String(latitude), longitude: String(longitude) });
    return await this.transport.request<ApiResponse<WeatherData>>(`/api/weather/current?${q.toString()}`);
  }

  async getAirQualityHistory(
    latitude: number,
    longitude: number,
    days: number = 7
  ): Promise<ApiResponse<AirQualityHistoryData>> {
    const q = new URLSearchParams({ latitude: String(latitude), longitude: String(longitude), days: String(days) });
    return await this.transport.request<ApiResponse<AirQualityHistoryData>>(`/api/air-quality/history?${q.toString()}`);
  }

  async getAirQualityForecast(
    latitude: number,
    longitude: number,
    days: number = 7
  ): Promise<ApiResponse<AirQualityForecastData>> {
    const q = new URLSearchParams({ latitude: String(latitude), longitude: String(longitude), days: String(days) });
    return await this.transport.request<ApiResponse<AirQualityForecastData>>(`/api/air-quality/forecast?${q.toString()}`);
  }

  async searchLocations(
    query: string,
    limit: number = 5
  ): Promise<ApiResponse<{ results: LocationItem[] }>> {
    const q = new URLSearchParams({ q: query, limit: String(limit) });
    return await this.transport.request<ApiResponse<{ results: LocationItem[] }>>(`/api/locations/search?${q.toString()}`);
  }

  async getDefaultLocations(): Promise<ApiResponse<LocationItem[]>> {
    return await this.transport.request<ApiResponse<LocationItem[]>>('/api/locations/default');
  }

  async getHealth(): Promise<BackendHealth> {
    return await this.transport.request<BackendHealth>('/api/health');
  }
}
