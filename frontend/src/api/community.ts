import {
  ApiResponse,
  CommunityOverviewResponse,
  CommunityChallengeItem,
  LogProgressRequest,
  LogProgressResponse,
} from '@/shared/types';
import { ApiTransport } from './client';

export class CommunityApi {
  constructor(private transport: ApiTransport) {}

  async getCommunityOverview(): Promise<ApiResponse<CommunityOverviewResponse>> {
    return await this.transport.request<ApiResponse<CommunityOverviewResponse>>('/api/community/overview');
  }

  async getCommunityChallenges(): Promise<ApiResponse<CommunityChallengeItem[]>> {
    return await this.transport.request<ApiResponse<CommunityChallengeItem[]>>('/api/community/challenges');
  }

  async joinCommunityChallenge(challengeId: number): Promise<ApiResponse<CommunityChallengeItem>> {
    return await this.transport.request<ApiResponse<CommunityChallengeItem>>(`/api/community/challenges/${challengeId}/join`, {
      method: 'POST',
    });
  }

  async logCommunityChallengeProgress(
    challengeId: number,
    increment: number = 1.0
  ): Promise<ApiResponse<LogProgressResponse>> {
    return await this.transport.request<ApiResponse<LogProgressResponse>>(`/api/community/challenges/${challengeId}/progress`, {
      method: 'POST',
      body: JSON.stringify({ increment }),
    });
  }

  async logCommunityProgress(
    challengeId: number,
    data: LogProgressRequest = { increment: 1.0 }
  ): Promise<ApiResponse<LogProgressResponse>> {
    return await this.transport.request<ApiResponse<LogProgressResponse>>(`/api/community/challenges/${challengeId}/progress`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async leaveCommunityChallenge(challengeId: number): Promise<ApiResponse<boolean>> {
    return await this.transport.request<ApiResponse<boolean>>(`/api/community/challenges/${challengeId}/leave`, {
      method: 'DELETE',
    });
  }
}
