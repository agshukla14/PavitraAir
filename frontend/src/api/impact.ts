import {
  ApiResponse,
  ImpactSummaryResponse,
  EmissionFactorItem,
  LogActionRequest,
  SustainabilityActionLog,
} from '@/shared/types';
import { ApiTransport } from './client';

export class ImpactApi {
  constructor(private transport: ApiTransport) {}

  async getImpactSummary(): Promise<ApiResponse<ImpactSummaryResponse>> {
    return await this.transport.request<ApiResponse<ImpactSummaryResponse>>('/api/impact/summary');
  }

  async getEmissionFactors(): Promise<ApiResponse<EmissionFactorItem[]>> {
    return await this.transport.request<ApiResponse<EmissionFactorItem[]>>('/api/impact/factors');
  }

  async logSustainabilityAction(
    data: LogActionRequest
  ): Promise<ApiResponse<SustainabilityActionLog>> {
    return await this.transport.request<ApiResponse<SustainabilityActionLog>>('/api/impact/log', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async logImpactAction(
    data: LogActionRequest
  ): Promise<ApiResponse<SustainabilityActionLog>> {
    return await this.logSustainabilityAction(data);
  }

  async deleteSustainabilityAction(logId: number): Promise<ApiResponse<boolean>> {
    return await this.transport.request<ApiResponse<boolean>>(`/api/impact/log/${logId}`, {
      method: 'DELETE',
    });
  }

  async deleteImpactAction(logId: number): Promise<ApiResponse<boolean>> {
    return await this.deleteSustainabilityAction(logId);
  }
}
