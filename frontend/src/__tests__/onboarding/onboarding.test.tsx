import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SettingsView } from '@/features/dashboard/settings/components/SettingsView';
import { OnboardingPage } from '@/features/onboarding/components/OnboardingPage';
import { api } from '@/api';

describe('SettingsView and OnboardingPage Component Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('SettingsView switches tabs and submits updates', async () => {
    vi.spyOn(api, 'updateProfile').mockResolvedValue({ success: true, data: {} as any });
    vi.spyOn(api, 'updateUserProfile').mockResolvedValue({ success: true, data: {} as any });
    vi.spyOn(api, 'updateUserHousehold').mockResolvedValue({ success: true, data: {} as any });
    vi.spyOn(api, 'updateUserPreferences').mockResolvedValue({ success: true, data: {} as any });

    render(<SettingsView onLocationUpdated={() => {}} />);

    // Personal tab is default
    expect(screen.getByText(/Personal & Location/i)).toBeInTheDocument();
    const saveProfileBtns = screen.getAllByRole('button', { name: /save changes|save settings/i });
    fireEvent.click(saveProfileBtns[0]);

    // Switch to Household tab
    fireEvent.click(screen.getByRole('button', { name: /Household Members/i }));
    expect(screen.getByText(/Elderly/i)).toBeInTheDocument();

    // Switch to Lifestyle & Commute tab
    fireEvent.click(screen.getByRole('button', { name: /Lifestyle & Commute/i }));
    expect(screen.getByText(/Commute Distance/i)).toBeInTheDocument();

    // Switch to Environmental Concerns tab
    fireEvent.click(screen.getByRole('button', { name: /Environmental Concerns/i }));
    expect(screen.getByText(/Work Environment/i)).toBeInTheDocument();
  });

  it('OnboardingPage navigates through all 5 steps and submits', async () => {
    const onComplete = vi.fn();
    vi.spyOn(api, 'submitOnboarding').mockResolvedValue({ success: true, data: {} as any });

    render(<OnboardingPage onComplete={onComplete} />);

    // Step 1: Basic Information
    expect(screen.getByText(/Step 1 of 5/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Aarav Sharma' } });
    // Select an age group
    const ageBtn = screen.getByRole('button', { name: /18.*35/i });
    fireEvent.click(ageBtn);

    // Search for a city
    const cityInput = screen.getByPlaceholderText(/Change location/i);
    fireEvent.change(cityInput, { target: { value: 'Ahmedabad' } });

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    // Step 2: Household & Vulnerability
    expect(screen.getByText(/Step 2 of 5/i)).toBeInTheDocument();
    // Adjust children, teenagers, adults, elderly
    const plusButtons = screen.getAllByRole('button', { name: '+' });
    plusButtons.forEach((btn) => fireEvent.click(btn));
    const minusButtons = screen.getAllByRole('button', { name: '-' });
    minusButtons.forEach((btn) => fireEvent.click(btn));

    // Check if "Update size to" appears and click it if present
    const updateSizeBtn = screen.queryByRole('button', { name: /Update size to/i });
    if (updateSizeBtn) fireEvent.click(updateSizeBtn);

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    // Step 3: Lifestyle & Commute
    expect(screen.getByText(/Step 3 of 5/i)).toBeInTheDocument();
    const occBtn = screen.getByRole('button', { name: 'Working professional' });
    fireEvent.click(occBtn);
    const transitBtn = screen.getByRole('button', { name: /Two-wheeler/i });
    fireEvent.click(transitBtn);

    const distSelect = screen.getByLabelText(/Daily Commute Distance/i);
    fireEvent.change(distSelect, { target: { value: '10–20 km' } });

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    // Step 4: Priorities & Clean Air Interventions
    expect(screen.getByText(/Step 4 of 5/i)).toBeInTheDocument();
    const indoorEnvBtn = screen.getByRole('button', { name: 'Indoor' });
    fireEvent.click(indoorEnvBtn);
    const yesPurifierBtn = screen.getByRole('button', { name: /Yes, equipped/i });
    fireEvent.click(yesPurifierBtn);

    const interestBtns = screen.getAllByRole('button', { name: /Solar|Electric/i });
    if (interestBtns.length > 0) {
      fireEvent.click(interestBtns[0]);
    }

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    // Step 5: Review Profile
    expect(screen.getByText(/Step 5 of 5/i)).toBeInTheDocument();
    const completeBtn = screen.getByRole('button', { name: /complete setup/i });
    fireEvent.click(completeBtn);

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalled();
    });
  });
});
