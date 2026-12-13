import { ApiResponse, SimulatorDefaultsResponse, SimulatorRunResponse, SimulatorScenarioRequest } from '@/shared/types';
import { ApiTransport } from './client';

export class SimulatorApi {
  constructor(private transport: ApiTransport) {}

  async getSimulatorDefaults(params?: {
    location?: string;
    latitude?: number;
    longitude?: number;
  }): Promise<ApiResponse<SimulatorDefaultsResponse>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) q.append('latitude', String(params.latitude));
    if (params?.longitude !== undefined && params?.longitude !== null) q.append('longitude', String(params.longitude));
    if (params?.location) q.append('location', params.location);
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.transport.request<ApiResponse<SimulatorDefaultsResponse>>(`/api/simulator/defaults${queryStr}`);
  }

  async runSimulation(
    data: SimulatorScenarioRequest
  ): Promise<ApiResponse<SimulatorRunResponse>> {
    return await this.transport.request<ApiResponse<SimulatorRunResponse>>('/api/simulator/run', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}
