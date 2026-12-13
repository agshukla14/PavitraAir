import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { getZoneMeta, getUrgencyBadge } from '@/features/dashboard/indoor/components/indoorUtils';
import { Navbar } from '@/shared/components/Navbar';
import { StepBasicInfo } from '@/features/onboarding/components/StepBasicInfo';
import { StepHousehold } from '@/features/onboarding/components/StepHousehold';
import { StepLifestyle } from '@/features/onboarding/components/StepLifestyle';
import { StepPreferences } from '@/features/onboarding/components/StepPreferences';
import { StepReview } from '@/features/onboarding/components/StepReview';
import { LandingPage } from '@/features/landing/components/LandingPage';
import { LocationSearchModal } from '@/features/dashboard/components/LocationSearchModal';
import { LoginPage } from '@/features/auth/components/LoginPage';
import { RegisterPage } from '@/features/auth/components/RegisterPage';
import { api } from '@/api';

describe('Indoor Utils & Navigation Views', () => {
  it('getZoneMeta covers all zones correctly', () => {
    expect(getZoneMeta('living_area').label).toBe('Living Area');
    expect(getZoneMeta('bedroom').label).toBe('Bedroom & Sleep Sanctuary');
    expect(getZoneMeta('kitchen').label).toBe('Kitchen & Cooking Zone');
    expect(getZoneMeta('cleaning').label).toBe('Cleaning & Maintenance');
    expect(getZoneMeta('all' as any).label).toBe('Whole-Home Air Hygiene');
  });

  it('getUrgencyBadge covers all priorities', () => {
    expect(getUrgencyBadge('high').label).toBe('High Priority');
    expect(getUrgencyBadge('medium').label).toBe('Recommended');
    expect(getUrgencyBadge('low').label).toBe('Routine');
  });

  it('renders Navbar and handles mobile menu toggling', () => {
    const onNavigate = vi.fn();
    render(<Navbar onNavigate={onNavigate} />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    const loginBtns = screen.getAllByRole('button', { name: /login/i });
    fireEvent.click(loginBtns[0]);
    expect(onNavigate).toHaveBeenCalledWith('login');

    const regBtns = screen.getAllByRole('button', { name: /get started/i });
    fireEvent.click(regBtns[0]);
    expect(onNavigate).toHaveBeenCalledWith('dashboard');

    // Desktop nav clicks
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(onNavigate).toHaveBeenCalledWith('landing');
    fireEvent.click(screen.getByRole('button', { name: 'Features' }));
    fireEvent.click(screen.getByRole('button', { name: 'How It Works' }));
    fireEvent.click(screen.getByRole('button', { name: 'About' }));

    // Mobile nav toggle and clicks
    const mobileMenuToggle = screen.getByLabelText(/toggle menu/i);
    fireEvent.click(mobileMenuToggle);
    expect(screen.getByLabelText(/close navigation menu/i)).toBeInTheDocument();

    const mobileFeatures = screen.getAllByRole('button', { name: 'Features' });
    fireEvent.click(mobileFeatures[mobileFeatures.length - 1]);
  });

  it('renders LandingPage and navigates', () => {
    const onNavigate = vi.fn();
    render(<LandingPage onNavigate={onNavigate} />);
    expect(screen.getAllByText(/Breathe Pure/i)[0]).toBeInTheDocument();

    const getStartedBtn = screen.getByRole('button', { name: /Get Started Free/i });
    fireEvent.click(getStartedBtn);
    expect(onNavigate).toHaveBeenCalledWith('dashboard');

    const exploreFeaturesBtn = screen.getByRole('button', { name: /Explore Features/i });
    fireEvent.click(exploreFeaturesBtn);

    const featureModules = screen.getAllByRole('button', { name: /Explore module/i });
    if (featureModules.length > 0) {
      fireEvent.click(featureModules[0]);
      expect(onNavigate).toHaveBeenCalledWith('dashboard');
    }
  });

  it('LocationSearchModal loads defaults, searches, and selects', async () => {
    vi.spyOn(api, 'getDefaultLocations').mockResolvedValue({
      success: true,
      data: [{ name: 'Bengaluru', display_name: 'Bengaluru, KA', state: 'Karnataka', country: 'India', latitude: 12.9, longitude: 77.5 }] as any,
    });
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(<LocationSearchModal isOpen={true} onClose={onClose} onSelectLocation={onSelect} currentLocationName="Delhi" />);

    expect(screen.getByText('Select Monitoring Location')).toBeInTheDocument();
    const cityBtn = await screen.findByText('Bengaluru');
    fireEvent.click(cityBtn);
    expect(onSelect).toHaveBeenCalled();

    const closeBtn = screen.getByLabelText(/Close dialog/i);
    fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalled();
  });

  it('LoginPage and RegisterPage navigation actions', () => {
    const onNavigate = vi.fn();
    const { unmount } = render(<LoginPage onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole('button', { name: /Create an account/i }));
    expect(onNavigate).toHaveBeenCalledWith('register');

    fireEvent.click(screen.getByRole('button', { name: /Return to home page/i }));
    expect(onNavigate).toHaveBeenCalledWith('landing');
    unmount();

    render(<RegisterPage onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole('button', { name: /Sign in/i }));
    expect(onNavigate).toHaveBeenCalledWith('login');
  });
});

describe('Onboarding Steps Isolated Unit Tests', () => {
  it('StepBasicInfo renders and triggers input updates', () => {
    const setFullName = vi.fn();
    const setAgeGroup = vi.fn();
    const setSearchQuery = vi.fn();
    const onSelectLocation = vi.fn();
    const setHouseholdSize = vi.fn();

    render(
      <StepBasicInfo
        fullName="Pavitra User"
        setFullName={setFullName}
        ageGroup="18–35"
        setAgeGroup={setAgeGroup}
        selectedLocation={{ name: 'Delhi', display_name: 'Delhi, India', state: 'Delhi', country: 'India', latitude: 28.6, longitude: 77.2 }}
        searchQuery="Mum"
        setSearchQuery={setSearchQuery}
        searchResults={[{ name: 'Mumbai', display_name: 'Mumbai, Maharashtra', state: 'Maharashtra', country: 'India', latitude: 19.0, longitude: 72.8 }]}
        isSearchingLocation={false}
        showLocationDropdown={true}
        onSelectLocation={onSelectLocation}
        householdSize={3}
        setHouseholdSize={setHouseholdSize}
      />
    );

    expect(screen.getByDisplayValue('Pavitra User')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'New Name' } });
    expect(setFullName).toHaveBeenCalledWith('New Name');

    const locItem = screen.getByText('Mumbai, Maharashtra');
    fireEvent.click(locItem);
    expect(onSelectLocation).toHaveBeenCalled();
  });

  it('StepHousehold renders counts and adjustments', () => {
    const setChildren = vi.fn();
    const setTeenagers = vi.fn();
    const setAdults = vi.fn();
    const setElderly = vi.fn();
    const setSize = vi.fn();

    render(
      <StepHousehold
        totalMembers={3}
        householdSize={4}
        setHouseholdSize={setSize}
        childrenCount={1}
        setChildrenCount={setChildren}
        teenagersCount={0}
        setTeenagersCount={setTeenagers}
        adultsCount={2}
        setAdultsCount={setAdults}
        elderlyCount={0}
        setElderlyCount={setElderly}
      />
    );

    expect(screen.getByText(/Members entered:/i)).toBeInTheDocument();
    const plusButtons = screen.getAllByRole('button', { name: '+' });
    fireEvent.click(plusButtons[0]);
    expect(setChildren).toHaveBeenCalledWith(2);

    const minusButtons = screen.getAllByRole('button', { name: '-' });
    fireEvent.click(minusButtons[0]);
    expect(setChildren).toHaveBeenCalledWith(0);
  });

  it('StepLifestyle renders and allows option selection', () => {
    const setOccupation = vi.fn();
    const setTransport = vi.fn();
    const setDistance = vi.fn();
    const setCommuteTime = vi.fn();
    const setOutdoorTime = vi.fn();
    const setExercise = vi.fn();

    render(
      <StepLifestyle
        occupation="Working professional"
        setOccupation={setOccupation}
        transportationMethod="Metro / Train"
        setTransportationMethod={setTransport}
        commuteDistance="10–20 km"
        setCommuteDistance={setDistance}
        commuteTime="Morning rush (7–10 AM)"
        setCommuteTime={setCommuteTime}
        outdoorTime="1–2 hours"
        setOutdoorTime={setOutdoorTime}
        exerciseFrequency="3–5 days/week"
        setExerciseFrequency={setExercise}
      />
    );

    expect(screen.getByText('Lifestyle & Commute')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Student' }));
    expect(setOccupation).toHaveBeenCalledWith('Student');
  });

  it('StepPreferences and StepReview render correctly', () => {
    const setWorkEnv = vi.fn();
    const setPurifier = vi.fn();
    const toggleInterest = vi.fn();
    const toggleConcern = vi.fn();

    render(
      <StepPreferences
        workEnvironment="Indoor"
        setWorkEnvironment={setWorkEnv}
        hasAirPurifier={true}
        setHasAirPurifier={setPurifier}
        sustainabilityInterests={['Public transit & carpooling']}
        toggleInterest={toggleInterest}
        environmentalConcerns={['Winter smog & inversion']}
        toggleConcern={toggleConcern}
      />
    );

    expect(screen.getByText('Environmental Preferences')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Outdoor' }));
    expect(setWorkEnv).toHaveBeenCalledWith('Outdoor');

    const onNavigateStep = vi.fn();
    render(
      <StepReview
        fullName="Aarav Sharma"
        ageGroup="18–35"
        selectedLocation={{ name: 'Delhi', display_name: 'Delhi, India', state: 'Delhi', country: 'India', latitude: 28.6, longitude: 77.2 }}
        householdSize={3}
        totalMembers={3}
        childrenCount={1}
        teenagersCount={0}
        adultsCount={2}
        elderlyCount={0}
        occupation="Engineer"
        transportationMethod="Metro"
        commuteDistance="10 km"
        commuteTime="Morning"
        outdoorTime="1 hr"
        exerciseFrequency="Daily"
        workEnvironment="Indoor"
        hasAirPurifier={true}
        environmentalConcerns={['Smog']}
        onNavigateStep={onNavigateStep}
      />
    );

    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();
    const editBtns = screen.getAllByRole('button', { name: /Edit/i });
    fireEvent.click(editBtns[0]);
    expect(onNavigateStep).toHaveBeenCalledWith(1);
    if (editBtns[1]) {
      fireEvent.click(editBtns[1]);
      expect(onNavigateStep).toHaveBeenCalledWith(2);
    }
    if (editBtns[2]) {
      fireEvent.click(editBtns[2]);
      expect(onNavigateStep).toHaveBeenCalledWith(3);
    }
    if (editBtns[3]) {
      fireEvent.click(editBtns[3]);
      expect(onNavigateStep).toHaveBeenCalledWith(4);
    }
  });
});
