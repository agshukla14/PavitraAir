import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '@/App';
import { api } from '@/api';
import { User } from '@/shared/types';

describe('Auth Flow: Login & Register Unmount Bug Reproduction (Step 1)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    window.location.hash = '#login';

    // Ensure session restore returns null on mount so LoginPage stays rendered
    vi.spyOn(api, 'refreshToken').mockResolvedValue(null as any);
    vi.spyOn(api, 'getToken').mockReturnValue(null);
  });

  it('login rejects with Invalid email or password - message is visible, email keeps value, LoginPage never unmounted', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(new Error('Invalid email or password.'));

    render(<App />);

    // Wait for LoginPage to render
    const emailInput = await screen.findByPlaceholderText(/name@pavitraair.org/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);

    fireEvent.change(emailInput, { target: { value: 'resident@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'WrongPassword123!' } });

    const submitBtn = screen.getByRole('button', { name: /sign in to dashboard/i });
    fireEvent.click(submitBtn);

    // The form must NOT unmount to a full-screen "Verifying PavitraAir Session..." loader
    expect(screen.queryByText(/Verifying PavitraAir Session.../i)).not.toBeInTheDocument();

    // The error must be visibly displayed
    expect(await screen.findByText(/Invalid email or password/i)).toBeInTheDocument();

    // The email field MUST keep its entered value
    expect(screen.getByPlaceholderText(/name@pavitraair.org/i)).toHaveValue('resident@example.com');
  });

  it('login rejects with network error - message is visible and email value is preserved', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(new TypeError('Failed to fetch'));

    render(<App />);

    const emailInput = await screen.findByPlaceholderText(/name@pavitraair.org/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);

    fireEvent.change(emailInput, { target: { value: 'network@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Password123!' } });

    fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

    expect(screen.queryByText(/Verifying PavitraAir Session.../i)).not.toBeInTheDocument();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/name@pavitraair.org/i)).toHaveValue('network@example.com');
  });

  it('login rejects with 429 rate limit - message is visible and email value is preserved', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(new Error('Too many attempts. Try again in 60 seconds.'));

    render(<App />);

    const emailInput = await screen.findByPlaceholderText(/name@pavitraair.org/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);

    fireEvent.change(emailInput, { target: { value: 'ratelimit@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Password123!' } });

    fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

    expect(screen.queryByText(/Verifying PavitraAir Session.../i)).not.toBeInTheDocument();
    expect(await screen.findByText(/Too many attempts/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/name@pavitraair.org/i)).toHaveValue('ratelimit@example.com');
  });

  it('login rejects with 500 server error - message is visible and email value is preserved', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(new Error('Something went wrong on our side. Please try again.'));

    render(<App />);

    const emailInput = await screen.findByPlaceholderText(/name@pavitraair.org/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);

    fireEvent.change(emailInput, { target: { value: 'servererr@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Password123!' } });

    fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

    expect(screen.queryByText(/Verifying PavitraAir Session.../i)).not.toBeInTheDocument();
    expect(await screen.findByText(/Something went wrong on our side/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/name@pavitraair.org/i)).toHaveValue('servererr@example.com');
  });

  it('login succeeds with onboarding_completed=true -> navigates to dashboard', async () => {
    const mockUser: User = {
      id: 10,
      email: 'completed@example.com',
      full_name: 'Aarav Sharma',
      is_active: true,
      created_at: new Date().toISOString(),
      profile: {
        id: 10,
        user_id: 10,
        onboarding_completed: true,
        created_at: new Date().toISOString(),
      },
    };

    vi.spyOn(api, 'login').mockResolvedValue({
      success: true,
      message: 'Login successful.',
      data: {
        access_token: 'token-123',
        token_type: 'bearer',
        expires_in: 1800,
        user: mockUser,
      },
    });

    render(<App />);

    const emailInput = await screen.findByPlaceholderText(/name@pavitraair.org/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);

    fireEvent.change(emailInput, { target: { value: 'completed@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'ValidPass123!' } });

    fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

    // Should navigate to dashboard
    await waitFor(() => {
      expect(window.location.hash).toBe('#dashboard');
    });
  });

  it('login succeeds with onboarding_completed=false -> navigates to onboarding', async () => {
    const mockUser: User = {
      id: 11,
      email: 'newuser@example.com',
      full_name: 'New User',
      is_active: true,
      created_at: new Date().toISOString(),
      profile: {
        id: 11,
        user_id: 11,
        onboarding_completed: false,
        created_at: new Date().toISOString(),
      },
    };

    vi.spyOn(api, 'login').mockResolvedValue({
      success: true,
      message: 'Login successful.',
      data: {
        access_token: 'token-456',
        token_type: 'bearer',
        expires_in: 1800,
        user: mockUser,
      },
    });

    render(<App />);

    const emailInput = await screen.findByPlaceholderText(/name@pavitraair.org/i);
    const passwordInput = screen.getByPlaceholderText(/••••••••/i);

    fireEvent.change(emailInput, { target: { value: 'newuser@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'ValidPass123!' } });

    fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

    // Should navigate to onboarding
    await waitFor(() => {
      expect(window.location.hash).toBe('#onboarding');
    });
  });

  it('register rejects with error - message is visible and typed fields are preserved', async () => {
    window.location.hash = '#register';
    vi.spyOn(api, 'register').mockRejectedValue(new Error('An account with this email address already exists.'));

    render(<App />);

    const nameInput = await screen.findByPlaceholderText(/aarav sharma/i);
    const emailInput = screen.getByPlaceholderText(/name@pavitraair\.org/i);
    const passwordInputs = screen.getAllByPlaceholderText(/••••••••/i);

    fireEvent.change(nameInput, { target: { value: 'Aarav Sharma' } });
    fireEvent.change(emailInput, { target: { value: 'existing@example.com' } });
    fireEvent.change(passwordInputs[0], { target: { value: 'SecurePass123!' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'SecurePass123!' } });

    fireEvent.click(screen.getByRole('button', { name: /create secure account/i }));

    expect(screen.queryByText(/Verifying PavitraAir Session.../i)).not.toBeInTheDocument();
    expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/aarav sharma/i)).toHaveValue('Aarav Sharma');
    expect(screen.getByPlaceholderText(/name@pavitraair\.org/i)).toHaveValue('existing@example.com');
  });

  it('handles pavitraair:unauthorized event by clearing user, redirecting to login, and showing session notice', async () => {
    window.location.hash = '#dashboard';
    const mockUser: User = {
      id: 20,
      email: 'active@example.com',
      full_name: 'Active User',
      is_active: true,
      created_at: new Date().toISOString(),
      profile: {
        id: 20,
        user_id: 20,
        onboarding_completed: true,
        created_at: new Date().toISOString(),
      },
    };

    vi.spyOn(api, 'refreshToken').mockResolvedValue({
      success: true,
      data: { access_token: 'valid-token', token_type: 'bearer', expires_in: 1800, user: mockUser },
    } as any);

    render(<App />);

    // Should be on dashboard initially
    await waitFor(() => {
      expect(window.location.hash).toBe('#dashboard');
    });

    // Fire pavitraair:unauthorized event from an API endpoint
    window.dispatchEvent(
      new CustomEvent('pavitraair:unauthorized', {
        detail: { endpoint: '/api/air-quality/current' },
      })
    );

    // Should navigate to #login and show notice
    await waitFor(() => {
      expect(window.location.hash).toBe('#login');
    });
    expect(await screen.findByText(/Session expired, please sign in again/i)).toBeInTheDocument();

    // Verify events from /api/auth/login are ignored
    window.dispatchEvent(
      new CustomEvent('pavitraair:unauthorized', {
        detail: { endpoint: '/api/auth/login' },
      })
    );
    // Should still be on #login without disruption
    expect(window.location.hash).toBe('#login');
  });
});

