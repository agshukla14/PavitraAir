import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/api';
import { LocationItem } from '@/shared/types';
import { AlertCircle } from 'lucide-react';
import { OnboardingHeader } from './OnboardingHeader';
import { OnboardingFooter } from './OnboardingFooter';
import { StepBasicInfo } from './StepBasicInfo';
import { StepHousehold } from './StepHousehold';
import { StepLifestyle } from './StepLifestyle';
import { StepPreferences } from './StepPreferences';
import { StepReview } from './StepReview';
import { buildOnboardingPayload } from './constants';

interface OnboardingPageProps {
  onComplete: () => void;
}

export const OnboardingPage: React.FC<OnboardingPageProps> = ({ onComplete }) => {
  const { user, submitOnboarding } = useAuth();
  const [step, setStep] = useState<number>(1);

  const [fullName, setFullName] = useState<string>(user?.full_name || '');
  const [ageGroup, setAgeGroup] = useState<string>(user?.profile?.age_group || '18–35');
  const [selectedLocation, setSelectedLocation] = useState<LocationItem>({
    name: 'Ahmedabad',
    state: 'Gujarat',
    country: 'India',
    latitude: 23.0225,
    longitude: 72.5714,
    display_name: 'Ahmedabad, Gujarat, India',
  });
  const [householdSize, setHouseholdSize] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<LocationItem[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState<boolean>(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState<boolean>(false);

  const [childrenCount, setChildrenCount] = useState<number>(0);
  const [teenagersCount, setTeenagersCount] = useState<number>(0);
  const [adultsCount, setAdultsCount] = useState<number>(1);
  const [elderlyCount, setElderlyCount] = useState<number>(0);

  const [occupation, setOccupation] = useState<string>('Working professional');
  const [transportationMethod, setTransportationMethod] = useState<string>('Car');
  const [commuteDistance, setCommuteDistance] = useState<string>('5–10 km');
  const [outdoorTime, setOutdoorTime] = useState<string>('1–2 hours');
  const [exerciseFrequency, setExerciseFrequency] = useState<string>('3–5 days/week');
  const [commuteTime, setCommuteTime] = useState<string>('Morning rush (7–10 AM)');

  const [workEnvironment, setWorkEnvironment] = useState<string>('Indoor');
  const [hasAirPurifier, setHasAirPurifier] = useState<boolean>(false);
  const [sustainabilityInterests, setSustainabilityInterests] = useState<string[]>([
    'Public transit & carpooling',
    'Home indoor air filtration',
  ]);
  const [environmentalConcerns, setEnvironmentalConcerns] = useState<string[]>([
    'Winter smog & inversion',
    'Children & elderly respiratory health',
  ]);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const totalMembers = childrenCount + teenagersCount + adultsCount + elderlyCount;

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearchingLocation(true);
      try {
        const res = await api.searchLocations(searchQuery.trim(), 5);
        if (res.success && res.data?.results) {
          setSearchResults(res.data.results);
          setShowLocationDropdown(true);
        }
      } catch (err) {
        console.warn('Location search error:', err);
      } finally {
        setIsSearchingLocation(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectLocation = (loc: LocationItem) => {
    setSelectedLocation(loc);
    setSearchQuery('');
    setShowLocationDropdown(false);
  };

  const toggleInterest = (interest: string) => {
    setSustainabilityInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const toggleConcern = (concernId: string) => {
    setEnvironmentalConcerns((prev) =>
      prev.includes(concernId) ? prev.filter((c) => c !== concernId) : [...prev, concernId]
    );
  };

  const handleNext = () => {
    setErrorMessage(null);
    if (step === 1) {
      if (!fullName.trim()) return setErrorMessage('Please enter your full name.');
      if (!selectedLocation) return setErrorMessage('Please select your city location.');
      if (householdSize < 1) return setErrorMessage('Household size must be at least 1.');
      if (adultsCount === 1 && totalMembers === 1 && householdSize > 1) setAdultsCount(householdSize);
      setStep(2);
      return;
    }
    if (step === 2) {
      if (totalMembers !== householdSize) {
        return setErrorMessage(
          `Household members total (${totalMembers}) does not match your entered household size (${householdSize}).`
        );
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!occupation) return setErrorMessage('Please select your occupation.');
      if (!transportationMethod) return setErrorMessage('Please select your primary transportation method.');
      setStep(4);
      return;
    }
    if (step === 4) {
      if (environmentalConcerns.length === 0) {
        return setErrorMessage('Please select at least one environmental concern.');
      }
      setStep(5);
      return;
    }
  };

  const handleFinalSubmit = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);
    const payload = buildOnboardingPayload({
      fullName,
      ageGroup,
      selectedLocation,
      householdSize,
      childrenCount,
      teenagersCount,
      adultsCount,
      elderlyCount,
      occupation,
      transportationMethod,
      commuteDistance,
      outdoorTime,
      exerciseFrequency,
      commuteTime,
      workEnvironment,
      hasAirPurifier,
      sustainabilityInterests,
      environmentalConcerns,
    });
    try {
      await submitOnboarding(payload);
      onComplete();
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save onboarding profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8">
      <OnboardingHeader step={step} setStep={setStep} />

      <div className="max-w-2xl mx-auto w-full bg-white rounded-2xl shadow-card border border-slate-200/80 p-6 sm:p-8">
        {errorMessage && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {step === 1 && (
          <StepBasicInfo
            fullName={fullName}
            setFullName={setFullName}
            ageGroup={ageGroup}
            setAgeGroup={setAgeGroup}
            selectedLocation={selectedLocation}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            searchResults={searchResults}
            isSearchingLocation={isSearchingLocation}
            showLocationDropdown={showLocationDropdown}
            onSelectLocation={handleSelectLocation}
            householdSize={householdSize}
            setHouseholdSize={setHouseholdSize}
          />
        )}

        {step === 2 && (
          <StepHousehold
            totalMembers={totalMembers}
            householdSize={householdSize}
            setHouseholdSize={setHouseholdSize}
            childrenCount={childrenCount}
            setChildrenCount={setChildrenCount}
            teenagersCount={teenagersCount}
            setTeenagersCount={setTeenagersCount}
            adultsCount={adultsCount}
            setAdultsCount={setAdultsCount}
            elderlyCount={elderlyCount}
            setElderlyCount={setElderlyCount}
          />
        )}

        {step === 3 && (
          <StepLifestyle
            occupation={occupation}
            setOccupation={setOccupation}
            transportationMethod={transportationMethod}
            setTransportationMethod={setTransportationMethod}
            commuteDistance={commuteDistance}
            setCommuteDistance={setCommuteDistance}
            commuteTime={commuteTime}
            setCommuteTime={setCommuteTime}
            outdoorTime={outdoorTime}
            setOutdoorTime={setOutdoorTime}
            exerciseFrequency={exerciseFrequency}
            setExerciseFrequency={setExerciseFrequency}
          />
        )}

        {step === 4 && (
          <StepPreferences
            workEnvironment={workEnvironment}
            setWorkEnvironment={setWorkEnvironment}
            hasAirPurifier={hasAirPurifier}
            setHasAirPurifier={setHasAirPurifier}
            sustainabilityInterests={sustainabilityInterests}
            toggleInterest={toggleInterest}
            environmentalConcerns={environmentalConcerns}
            toggleConcern={toggleConcern}
          />
        )}

        {step === 5 && (
          <StepReview
            fullName={fullName}
            ageGroup={ageGroup}
            selectedLocation={selectedLocation}
            householdSize={householdSize}
            totalMembers={totalMembers}
            childrenCount={childrenCount}
            teenagersCount={teenagersCount}
            adultsCount={adultsCount}
            elderlyCount={elderlyCount}
            occupation={occupation}
            transportationMethod={transportationMethod}
            commuteDistance={commuteDistance}
            commuteTime={commuteTime}
            outdoorTime={outdoorTime}
            exerciseFrequency={exerciseFrequency}
            workEnvironment={workEnvironment}
            hasAirPurifier={hasAirPurifier}
            environmentalConcerns={environmentalConcerns}
            onNavigateStep={(s) => setStep(s)}
          />
        )}

        <OnboardingFooter
          step={step}
          isSubmitting={isSubmitting}
          onBack={() => {
            setErrorMessage(null);
            setStep(step - 1);
          }}
          onNext={handleNext}
          onSubmit={handleFinalSubmit}
        />
      </div>

      <div className="mt-6 text-center text-[11px] text-slate-400">
        PavitraAir Privacy Promise: We only use your lifestyle data to synthesize hyper-local air quality advice.
      </div>
    </main>
  );
};
