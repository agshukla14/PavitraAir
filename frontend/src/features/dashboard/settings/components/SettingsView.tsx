import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { api } from '@/api';
import { LocationItem } from '@/shared/types';
import { ProfileSettingsTab } from './ProfileSettingsTab';
import { HouseholdSettingsTab } from './HouseholdSettingsTab';
import { LifestyleSettingsTab } from './LifestyleSettingsTab';
import { EnvironmentalSettingsTab } from './EnvironmentalSettingsTab';
import { SettingsTabsHeader } from './SettingsTabsHeader';
import {
  AGE_GROUPS,
  OCCUPATIONS,
  COMMUTE_DISTANCES,
  COMMUTE_TIMES,
  OUTDOOR_TIMES,
  EXERCISE_FREQUENCIES,
  TRANSPORT_METHODS,
  SUSTAINABILITY_OPTIONS,
  CONCERN_OPTIONS,
} from './settingsConstants';

interface SettingsViewProps {
  onLocationUpdated?: (loc: LocationItem) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onLocationUpdated }) => {
  const { user, updateUserLocally } = useAuth();
  const { t, language } = useI18n();
  const [activeTab, setActiveTab] = useState<'profile' | 'household' | 'lifestyle' | 'environmental'>('profile');

  const [fullName, setFullName] = useState<string>(user?.full_name || '');
  const [ageGroup, setAgeGroup] = useState<string>(user?.profile?.age_group || '18–35');
  const [city, setCity] = useState<string>(user?.profile?.city || 'New Delhi');
  const [state, setState] = useState<string>(user?.profile?.state || 'Delhi');
  const [country, setCountry] = useState<string>(user?.profile?.country || 'India');
  const [latitude, setLatitude] = useState<number | undefined>(user?.profile?.latitude ?? 28.6139);
  const [longitude, setLongitude] = useState<number | undefined>(user?.profile?.longitude ?? 77.2090);
  const [householdSize, setHouseholdSize] = useState<number>(user?.profile?.household_size || 1);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [childrenCount, setChildrenCount] = useState<number>(user?.household?.children_count || 0);
  const [teenagersCount, setTeenagersCount] = useState<number>(user?.household?.teenagers_count || 0);
  const [adultsCount, setAdultsCount] = useState<number>(user?.household?.adults_count || 1);
  const [elderlyCount, setElderlyCount] = useState<number>(user?.household?.elderly_count || 0);

  const [occupation, setOccupation] = useState<string>(user?.lifestyle?.occupation || 'Working professional');
  const [transportationMethod, setTransportationMethod] = useState<string>(user?.lifestyle?.transportation_method || 'Car');
  const [commuteDistance, setCommuteDistance] = useState<string>(user?.lifestyle?.commute_distance || '5–10 km');
  const [commuteTime, setCommuteTime] = useState<string>(user?.lifestyle?.commute_time || 'Morning rush (7–10 AM)');
  const [outdoorTime, setOutdoorTime] = useState<string>(user?.lifestyle?.outdoor_time || '1–2 hours');
  const [exerciseFrequency, setExerciseFrequency] = useState<string>(user?.lifestyle?.exercise_frequency || '3–5 days/week');

  const [workEnvironment, setWorkEnvironment] = useState<string>(user?.lifestyle?.work_environment || 'Indoor');
  const [hasAirPurifier, setHasAirPurifier] = useState<boolean>(Boolean(user?.lifestyle?.has_air_purifier));
  const [sustainabilityInterests, setSustainabilityInterests] = useState<string[]>(
    user?.lifestyle?.sustainability_interests || ['Public transit & carpooling']
  );
  const [environmentalConcerns, setEnvironmentalConcerns] = useState<string[]>(
    user?.lifestyle?.environmental_concerns || ['Winter smog & inversion']
  );

  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.searchLocations(searchQuery.trim(), 5);
        if (res.success && res.data?.results) {
          setSearchResults(res.data.results);
        }
      } catch (err) {
        console.warn('Search location error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectLocation = (loc: LocationItem) => {
    setCity(loc.name);
    setState(loc.state || '');
    setCountry(loc.country || 'India');
    setLatitude(loc.latitude);
    setLongitude(loc.longitude);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    const payload = {
      basic_info: {
        full_name: fullName.trim(),
        age_group: ageGroup,
        city,
        state,
        country,
        latitude,
        longitude,
        household_size: householdSize,
        preferred_language: language,
      },
      household: {
        children_count: childrenCount,
        teenagers_count: teenagersCount,
        adults_count: adultsCount,
        elderly_count: elderlyCount,
      },
      lifestyle: {
        occupation,
        transportation_method: transportationMethod,
        commute_distance: commuteDistance,
        outdoor_time: outdoorTime,
        exercise_frequency: exerciseFrequency,
        commute_time: commuteTime,
      },
      environmental: {
        work_environment: workEnvironment,
        has_air_purifier: hasAirPurifier,
        sustainability_interests: sustainabilityInterests,
        environmental_concerns: environmentalConcerns,
      },
    };

    try {
      const res = await api.updateProfile(payload);
      if (res && res.data) {
        setSuccessMessage(t('settings.saved'));
        if (updateUserLocally) {
          updateUserLocally(res.data);
        }
        if (onLocationUpdated && latitude !== undefined && longitude !== undefined) {
          onLocationUpdated({
            name: city,
            state,
            country,
            latitude,
            longitude,
            display_name: `${city}${state ? ', ' + state : ''}, ${country}`,
          });
        }
      }
    } catch (err: unknown) {
      console.error('Settings update failed:', err);
      const msg = err instanceof Error ? err.message : t('common.error');
      setErrorMessage(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleInterest = (interest: string) => {
    setSustainabilityInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]
    );
  };

  const handleToggleConcern = (concernId: string) => {
    setEnvironmentalConcerns((prev) =>
      prev.includes(concernId) ? prev.filter((c) => c !== concernId) : [...prev, concernId]
    );
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSave();
  };

  return (
    <div className="space-y-6">
      <SettingsTabsHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        successMessage={successMessage}
        errorMessage={errorMessage}
      />

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        {activeTab === 'profile' && (
          <ProfileSettingsTab
            fullName={fullName}
            setFullName={setFullName}
            email={user?.email || ''}
            ageGroup={ageGroup}
            setAgeGroup={setAgeGroup}
            ageGroups={AGE_GROUPS}
            householdSize={householdSize}
            setHouseholdSize={setHouseholdSize}
            city={city}
            state={state}
            country={country}
            latitude={latitude}
            longitude={longitude}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            searchResults={searchResults}
            isSearching={isSearching}
            onSelectLocation={handleSelectLocation}
            isSaving={isSaving}
            onSubmit={handleFormSubmit}
          />
        )}

        {activeTab === 'household' && (
          <HouseholdSettingsTab
            childrenCount={childrenCount}
            setChildrenCount={setChildrenCount}
            teenagersCount={teenagersCount}
            setTeenagersCount={setTeenagersCount}
            adultsCount={adultsCount}
            setAdultsCount={setAdultsCount}
            elderlyCount={elderlyCount}
            setElderlyCount={setElderlyCount}
            isSaving={isSaving}
            onSubmit={handleFormSubmit}
          />
        )}

        {activeTab === 'lifestyle' && (
          <LifestyleSettingsTab
            occupation={occupation}
            setOccupation={setOccupation}
            occupations={OCCUPATIONS}
            transportationMethod={transportationMethod}
            setTransportationMethod={setTransportationMethod}
            transportMethods={TRANSPORT_METHODS}
            commuteDistance={commuteDistance}
            setCommuteDistance={setCommuteDistance}
            commuteDistances={COMMUTE_DISTANCES}
            commuteTime={commuteTime}
            setCommuteTime={setCommuteTime}
            commuteTimes={COMMUTE_TIMES}
            outdoorTime={outdoorTime}
            setOutdoorTime={setOutdoorTime}
            outdoorTimes={OUTDOOR_TIMES}
            exerciseFrequency={exerciseFrequency}
            setExerciseFrequency={setExerciseFrequency}
            exerciseFrequencies={EXERCISE_FREQUENCIES}
            isSaving={isSaving}
            onSubmit={handleFormSubmit}
          />
        )}

        {activeTab === 'environmental' && (
          <EnvironmentalSettingsTab
            workEnvironment={workEnvironment}
            setWorkEnvironment={setWorkEnvironment}
            hasAirPurifier={hasAirPurifier}
            setHasAirPurifier={setHasAirPurifier}
            sustainabilityInterests={sustainabilityInterests}
            sustainabilityOptions={SUSTAINABILITY_OPTIONS}
            onToggleInterest={handleToggleInterest}
            environmentalConcerns={environmentalConcerns}
            concernOptions={CONCERN_OPTIONS}
            onToggleConcern={handleToggleConcern}
            isSaving={isSaving}
            onSubmit={handleFormSubmit}
          />
        )}

        <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between">
          <p className="text-xs text-slate-400">{t('settings.subtitle')}</p>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer disabled:opacity-50"
          >
            {isSaving ? t('settings.saving') : t('settings.saveSettings')}
          </button>
        </div>
      </div>
    </div>
  );
};
