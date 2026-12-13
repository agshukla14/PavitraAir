import {
  ApiResponse,
  PersonalizedRecommendationsResponse,
  RecommendationHistoryItem,
  ChatRequest,
  ChatResponse,
  RecommendationProviderStatus,
} from '@/shared/types';
import { ApiTransport } from './client';

export class ChatApi {
  constructor(private transport: ApiTransport) {}

  async getPersonalizedRecommendations(params?: {
    latitude?: number;
    longitude?: number;
    location?: string;
  }): Promise<ApiResponse<PersonalizedRecommendationsResponse>> {
    const q = new URLSearchParams();
    if (params?.latitude !== undefined && params?.latitude !== null) {
      q.append('latitude', String(params.latitude));
    }
    if (params?.longitude !== undefined && params?.longitude !== null) {
      q.append('longitude', String(params.longitude));
    }
    if (params?.location) {
      q.append('location', params.location);
    }
    const queryStr = q.toString() ? `?${q.toString()}` : '';
    return await this.transport.request<ApiResponse<PersonalizedRecommendationsResponse>>(
      `/api/recommendations/personalized${queryStr}`
    );
  }

  async getRecommendationHistory(
    limit: number = 10
  ): Promise<ApiResponse<RecommendationHistoryItem[]>> {
    return await this.transport.request<ApiResponse<RecommendationHistoryItem[]>>(
      `/api/recommendations/history?limit=${limit}`
    );
  }

  async sendChatMessage(
    data: ChatRequest
  ): Promise<ApiResponse<ChatResponse>> {
    return await this.transport.request<ApiResponse<ChatResponse>>(
      '/api/recommendations/chat',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
  }

  async getRecommendationStatus(): Promise<ApiResponse<RecommendationProviderStatus>> {
    return await this.transport.request<ApiResponse<RecommendationProviderStatus>>(
      '/api/recommendations/status'
    );
  }
}
