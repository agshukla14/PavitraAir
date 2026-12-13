import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { App } from '@/App';
import { api } from '@/api';

describe('App Routing & View Transitions', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.location.hash = '';
    vi.spyOn(api, 'refreshToken').mockResolvedValue(null);
  });

  it('renders LandingPage by default and navigates to Login and Register', async () => {
    vi.spyOn(api, 'getHealth').mockResolvedValue({ status: 'healthy' } as any);
    vi.spyOn(api, 'getCurrentAirQuality').mockResolvedValue({
      success: true,
      data: { aqi: 110, category: 'Unhealthy for Sensitive Groups', location: 'Delhi', pm25: 45.2, temperature: 22, humidity: 55 } as any,
    });
    vi.spyOn(api, 'getCurrentWeather').mockResolvedValue({
      success: true,
      data: { temperature: 25, humidity: 60 } as any,
    });

    render(<App />);

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    // Check skip to main content link
    const skipLink = screen.getByText(/skip to main content/i);
    expect(skipLink).toBeInTheDocument();
    expect(skipLink.getAttribute('href')).toBe('#main-content');

    // Trigger hashchange to #login
    window.location.hash = '#login';
    window.dispatchEvent(new HashChangeEvent('hashchange'));

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /sign in to your account/i })).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    // Trigger hashchange to #register
    window.location.hash = '#register';
    window.dispatchEvent(new HashChangeEvent('hashchange'));

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: /create your/i })).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
  });

  it('redirects unauthenticated user accessing #dashboard to #login', async () => {
    vi.spyOn(api, 'refreshToken').mockResolvedValue(null);
    window.location.hash = '#dashboard';

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to your account/i })).toBeInTheDocument();
    });
  });

  it('redirects authenticated user with incomplete onboarding to #onboarding', async () => {
    vi.spyOn(api, 'refreshToken').mockResolvedValue({
      success: true,
      data: {
        access_token: 'mock-token',
        user: {
          id: '1',
          email: 'test@example.com',
          full_name: 'Test User',
          onboarding_completed: false,
        } as any,
      },
    } as any);
    window.location.hash = '#dashboard';

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Personalize Your Clean Air Experience/i)).toBeInTheDocument();
    });
  });
});
