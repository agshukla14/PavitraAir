import { ApiResponse, IndoorGuidancePlan } from '@/shared/types';
import { ApiTransport } from './client';

export class IndoorApi {
  constructor(private transport: ApiTransport) {}

  async getIndoorGuidance(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<IndoorGuidancePlan>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) q.append('latitude', String(params.latitude));
    if (params?.longitude !== undefined && params?.longitude !== null) q.append('longitude', String(params.longitude));
    if (params?.location) q.append('location', params.location);
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.transport.request<ApiResponse<IndoorGuidancePlan>>(`/api/indoor/guidance${queryStr}`);
  }

  async refreshIndoorGuidance(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<IndoorGuidancePlan>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) q.append('latitude', String(params.latitude));
    if (params?.longitude !== undefined && params?.longitude !== null) q.append('longitude', String(params.longitude));
    if (params?.location) q.append('location', params.location);
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.transport.request<ApiResponse<IndoorGuidancePlan>>(`/api/indoor/refresh${queryStr}`, {
      method: 'POST',
      body: JSON.stringify(params || {}),
    });
  }

  async updateIndoorActionStatus(
    itemId: number,
    isCompleted: boolean
  ): Promise<ApiResponse<IndoorGuidancePlan>> {
    return await this.transport.request<ApiResponse<IndoorGuidancePlan>>(`/api/indoor/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_completed: isCompleted }),
    });
  }

  async toggleIndoorItem(
    itemId: number,
    isCompleted: boolean
  ): Promise<ApiResponse<IndoorGuidancePlan>> {
    return await this.updateIndoorActionStatus(itemId, isCompleted);
  }
}
