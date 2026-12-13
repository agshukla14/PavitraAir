import { ApiResponse, DailyActionPlan } from '@/shared/types';
import { ApiTransport } from './client';

export class PlannerApi {
  constructor(private transport: ApiTransport) {}

  async getTodayActionPlan(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<DailyActionPlan>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) q.append('latitude', String(params.latitude));
    if (params?.longitude !== undefined && params?.longitude !== null) q.append('longitude', String(params.longitude));
    if (params?.location) q.append('location', params.location);
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.transport.request<ApiResponse<DailyActionPlan>>(`/api/planner/today${queryStr}`);
  }

  async regenerateActionPlan(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<DailyActionPlan>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) q.append('latitude', String(params.latitude));
    if (params?.longitude !== undefined && params?.longitude !== null) q.append('longitude', String(params.longitude));
    if (params?.location) q.append('location', params.location);
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.transport.request<ApiResponse<DailyActionPlan>>(`/api/planner/generate${queryStr}`, {
      method: 'POST',
      body: JSON.stringify(params || {}),
    });
  }

  async updateActionItemStatus(
    itemId: number,
    isCompleted: boolean
  ): Promise<ApiResponse<DailyActionPlan>> {
    return await this.transport.request<ApiResponse<DailyActionPlan>>(`/api/planner/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_completed: isCompleted }),
    });
  }

  async toggleActionItem(
    itemId: number,
    isCompleted: boolean
  ): Promise<ApiResponse<DailyActionPlan>> {
    return await this.updateActionItemStatus(itemId, isCompleted);
  }
}
