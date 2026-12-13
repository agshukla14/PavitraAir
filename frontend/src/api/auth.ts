import { ApiResponse, AuthResponse, User, UserProfile, HouseholdMember, LifestylePreference, OnboardingPayload } from '@/shared/types';
import { ApiTransport } from './client';

export class AuthApi {
  constructor(private transport: ApiTransport) {}

  async register(data: { full_name: string; email: string; password: string }): Promise<ApiResponse<AuthResponse>> {
    const res = await this.transport.request<ApiResponse<AuthResponse>>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.data?.access_token) {
      this.transport.setToken(res.data.access_token);
    }
    return res;
  }

  async login(data: { email: string; password: string }): Promise<ApiResponse<AuthResponse>> {
    const res = await this.transport.request<ApiResponse<AuthResponse>>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.data?.access_token) {
      this.transport.setToken(res.data.access_token);
    }
    return res;
  }

  async logout(): Promise<ApiResponse<null>> {
    try {
      await this.transport.request<ApiResponse<null>>('/api/auth/logout', { method: 'POST' });
    } catch {
      // Proceed even if network fails
    } finally {
      this.transport.setToken(null);
    }
    return { success: true, message: 'Logged out successfully.', data: null };
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    return await this.transport.request<ApiResponse<User>>('/api/auth/me');
  }

  async getUserProfile(): Promise<ApiResponse<UserProfile>> {
    return await this.transport.request<ApiResponse<UserProfile>>('/api/users/profile');
  }

  async updateUserProfile(data: {
    full_name?: string;
    age_group?: string;
    city?: string;
    state?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
    household_size?: number;
  }): Promise<ApiResponse<User>> {
    return await this.transport.request<ApiResponse<User>>('/api/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getOnboardingStatus(): Promise<ApiResponse<{ onboarding_completed: boolean; user: User }>> {
    return await this.transport.request<ApiResponse<{ onboarding_completed: boolean; user: User }>>('/api/users/onboarding');
  }

  async submitOnboarding(data: OnboardingPayload): Promise<ApiResponse<User>> {
    return await this.transport.request<ApiResponse<User>>('/api/users/onboarding', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateOnboarding(data: OnboardingPayload): Promise<ApiResponse<User>> {
    return await this.transport.request<ApiResponse<User>>('/api/users/onboarding', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateProfile(data: OnboardingPayload): Promise<ApiResponse<User>> {
    return await this.updateOnboarding(data);
  }

  async getUserHousehold(): Promise<ApiResponse<HouseholdMember>> {
    return await this.transport.request<ApiResponse<HouseholdMember>>('/api/users/household');
  }

  async updateUserHousehold(data: {
    children_count: number;
    teenagers_count: number;
    adults_count: number;
    elderly_count: number;
  }): Promise<ApiResponse<HouseholdMember>> {
    return await this.transport.request<ApiResponse<HouseholdMember>>('/api/users/household', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getUserPreferences(): Promise<ApiResponse<LifestylePreference>> {
    return await this.transport.request<ApiResponse<LifestylePreference>>('/api/users/preferences');
  }

  async updateUserPreferences(data: {
    occupation?: string;
    transportation_method?: string;
    commute_distance?: string;
    outdoor_time?: string;
    exercise_frequency?: string;
    commute_time?: string;
    work_environment?: string;
    has_air_purifier?: boolean;
    sustainability_interests?: string[];
    environmental_concerns?: string[];
  }): Promise<ApiResponse<LifestylePreference>> {
    return await this.transport.request<ApiResponse<LifestylePreference>>('/api/users/preferences', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }
}
