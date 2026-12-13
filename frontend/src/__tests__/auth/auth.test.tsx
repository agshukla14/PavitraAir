import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthProvider } from '@/context/AuthContext';
import { LoginPage } from '@/features/auth/components/LoginPage';
import { RegisterPage } from '@/features/auth/components/RegisterPage';
import { OnboardingPage } from '@/features/onboarding/components/OnboardingPage';
import { SettingsView } from '@/features/dashboard/settings/components/SettingsView';
import { api } from '@/api';
import { User } from '@/shared/types';

describe('Frontend Authentication & Lifestyle Profiling', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------
  // 1. LoginPage Tests
  // -------------------------------------------------------------
  describe('LoginPage Component', () => {
    it('validates empty and malformed email inputs', async () => {
      const mockNavigate = vi.fn();
      render(
        <AuthProvider>
          <LoginPage onNavigate={mockNavigate} />
        </AuthProvider>
      );

      const form = screen.getByRole('button', { name: /sign in to dashboard/i }).closest('form')!;
      fireEvent.submit(form);

      expect(await screen.findByText(/please enter your email address/i)).toBeInTheDocument();

      const emailInput = screen.getByPlaceholderText(/name@pavitraair.org/i);
      fireEvent.change(emailInput, { target: { value: 'not-an-email' } });
      fireEvent.submit(form);

      expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
    });

    it('submits valid credentials and triggers successful login navigation', async () => {
      const mockNavigate = vi.fn();
      const mockUser: User = {
        id: 1,
        email: 'test@example.com',
        full_name: 'Test User',
        is_active: true,
        created_at: new Date().toISOString(),
        profile: {
          id: 1,
          user_id: 1,
          onboarding_completed: true,
          created_at: new Date().toISOString(),
        },
      };

      vi.spyOn(api, 'login').mockResolvedValue({
        success: true,
        message: 'Login successful.',
        data: {
          access_token: 'test-jwt-token',
          token_type: 'bearer',
          expires_in: 86400,
          user: mockUser,
        },
      });

      render(
        <AuthProvider>
          <LoginPage onNavigate={mockNavigate} />
        </AuthProvider>
      );

      fireEvent.change(screen.getByPlaceholderText(/name@pavitraair.org/i), {
        target: { value: 'test@example.com' },
      });
      fireEvent.change(screen.getByPlaceholderText(/••••••••/i), {
        target: { value: 'Password123!' },
      });

      fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

      expect(await screen.findByText(/signed in successfully/i)).toBeInTheDocument();
      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('dashboard'), { timeout: 1500 });
    });
  });

  // -------------------------------------------------------------
  // 2. RegisterPage Tests
  // -------------------------------------------------------------
  describe('RegisterPage Component', () => {
    it('validates password matching and strength', async () => {
      const mockNavigate = vi.fn();
      render(
        <AuthProvider>
          <RegisterPage onNavigate={mockNavigate} />
        </AuthProvider>
      );

      fireEvent.change(screen.getByPlaceholderText(/aarav sharma/i), {
        target: { value: 'Aarav' },
      });
      fireEvent.change(screen.getByPlaceholderText(/name@pavitraair\.org/i), {
        target: { value: 'aarav@example.com' },
      });
      fireEvent.change(screen.getAllByPlaceholderText(/••••••••/i)[0], {
        target: { value: 'short' },
      });
      fireEvent.change(screen.getAllByPlaceholderText(/••••••••/i)[1], {
        target: { value: 'short' },
      });

      fireEvent.click(screen.getByRole('button', { name: /create secure account/i }));

      expect(
        await screen.findByText(/password must be at least 8 characters long/i)
      ).toBeInTheDocument();
    });

    it('submits registration and redirects to onboarding', async () => {
      const mockNavigate = vi.fn();
      const mockUser: User = {
        id: 2,
        email: 'newuser@example.com',
        full_name: 'New User',
        is_active: true,
        created_at: new Date().toISOString(),
        profile: {
          id: 2,
          user_id: 2,
          onboarding_completed: false,
          created_at: new Date().toISOString(),
        },
      };

      vi.spyOn(api, 'register').mockResolvedValue({
        success: true,
        message: 'Account registered.',
        data: {
          access_token: 'new-jwt-token',
          token_type: 'bearer',
          expires_in: 86400,
          user: mockUser,
        },
      });

      render(
        <AuthProvider>
          <RegisterPage onNavigate={mockNavigate} />
        </AuthProvider>
      );

      fireEvent.change(screen.getByPlaceholderText(/aarav sharma/i), {
        target: { value: 'New User' },
      });
      fireEvent.change(screen.getByPlaceholderText(/name@pavitraair\.org/i), {
        target: { value: 'newuser@example.com' },
      });
      fireEvent.change(screen.getAllByPlaceholderText(/••••••••/i)[0], {
        target: { value: 'ValidPass123!' },
      });
      fireEvent.change(screen.getAllByPlaceholderText(/••••••••/i)[1], {
        target: { value: 'ValidPass123!' },
      });

      fireEvent.click(screen.getByRole('button', { name: /create secure account/i }));

      expect(await screen.findByText(/account created successfully/i)).toBeInTheDocument();
      await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('onboarding'), { timeout: 1500 });
    });
  });

  // -------------------------------------------------------------
  // 3. Multi-Step Onboarding Navigation & Validation
  // -------------------------------------------------------------
  describe('Onboarding Wizard Flow', () => {
    it('advances through steps and validates household consistency in Step 2', async () => {
      const mockComplete = vi.fn();
      render(
        <AuthProvider>
          <OnboardingPage onComplete={mockComplete} />
        </AuthProvider>
      );

      // Step 1: Basic info is visible
      expect(screen.getByText(/step 1 of 5/i)).toBeInTheDocument();
      expect(screen.getByText(/basic information/i)).toBeInTheDocument();

      // Enter full name and continue
      fireEvent.change(screen.getByPlaceholderText(/e\.g\. aarav sharma/i), {
        target: { value: 'Aarav Sharma' },
      });

      const continueBtn = screen.getByRole('button', { name: /continue/i });
      fireEvent.click(continueBtn);

      // Should now be on Step 2: Household Demographics
      expect(await screen.findByText(/step 2 of 5/i)).toBeInTheDocument();
      expect(screen.getByText(/household demographics/i)).toBeInTheDocument();

      // Step 2 has 1 adult by default, which matches householdSize=1
      fireEvent.click(continueBtn);

      // Should now be on Step 3: Lifestyle
      expect(await screen.findByText(/step 3 of 5/i)).toBeInTheDocument();
      expect(screen.getByText(/lifestyle & commute/i)).toBeInTheDocument();

      fireEvent.click(continueBtn);

      // Step 4: Environmental Preferences
      expect(await screen.findByText(/step 4 of 5/i)).toBeInTheDocument();

      fireEvent.click(continueBtn);

      // Step 5: Profile Review
      expect(await screen.findByText(/step 5 of 5/i)).toBeInTheDocument();
      expect(screen.getByText(/profile review/i)).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /complete setup & launch dashboard/i })
      ).toBeInTheDocument();
    });
  });

  // -------------------------------------------------------------
  // 4. SettingsView Component
  // -------------------------------------------------------------
  describe('SettingsView Component', () => {
    it('renders tabs and allows updating profile information', async () => {
      const mockLocationUpdate = vi.fn();
      render(
        <AuthProvider>
          <SettingsView onLocationUpdated={mockLocationUpdate} />
        </AuthProvider>
      );

      expect(screen.getByText(/personal & location/i)).toBeInTheDocument();
      expect(screen.getByText(/household members/i)).toBeInTheDocument();
      expect(screen.getByText(/lifestyle & commute/i)).toBeInTheDocument();
      expect(screen.getByText(/environmental concerns/i)).toBeInTheDocument();

      // Switch to Household tab
      fireEvent.click(screen.getByText(/household members/i));
      expect(screen.getByText(/total household count/i)).toBeInTheDocument();

      // Switch to Lifestyle tab
      fireEvent.click(screen.getByText(/lifestyle & commute/i));
      expect(screen.getByText(/primary commute mode/i)).toBeInTheDocument();
    });
  });

  // -------------------------------------------------------------
  // 5. In-Memory Auth Token Management (Security Hardening)
  // -------------------------------------------------------------
  describe('In-Memory Token Management', () => {
    it('manages token in memory only and never stores in localStorage', () => {
      api.setToken('test-token-123');
      expect(api.getToken()).toBe('test-token-123');
      expect(localStorage.getItem('pavitraair_token')).toBeNull();

      api.setToken(null);
      expect(api.getToken()).toBeNull();
      expect(localStorage.getItem('pavitraair_token')).toBeNull();
    });
  });
});
