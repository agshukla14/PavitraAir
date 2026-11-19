import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { LocationItem } from '../../types';
import {
  User,
  Users,
  Briefcase,
  Leaf,
  MapPin,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
} from 'lucide-react';

interface SettingsViewProps {
  onLocationUpdated?: (loc: LocationItem) => void;
}

const AGE_GROUPS = ['Below 12', '12–17', '18–35', '36–60', 'Above 60'];
const OCCUPATIONS = ['Student', 'Working professional', 'Work from home', 'Homemaker', 'Other'];
const COMMUTE_DISTANCES = ['Below 5 km', '5–10 km', '10–20 km', 'Above 20 km'];
const COMMUTE_TIMES = [
  'Morning rush (7–10 AM)',
  'Midday (10 AM–4 PM)',
  'Evening rush (4–8 PM)',
  'Late night (After 8 PM)',
  'Flexible / None',
];
const OUTDOOR_TIMES = ['Below 1 hour', '1–2 hours', '2–4 hours', 'Above 4 hours'];
const EXERCISE_FREQUENCIES = ['Daily', '3–5 days/week', '1–2 days/week', 'Rarely/Never'];

const TRANSPORT_METHODS = [
  'Two-wheeler',
  'Car',
  'Public transportation',
  'Walking',
  'Cycling',
  'Other',
];

const SUSTAINABILITY_OPTIONS = [
  'Electric vehicles (EVs)',
  'Public transit & carpooling',
  'Solar & clean household energy',
  'Reducing plastic & household waste',
  'Tree planting & urban greening',
  'Home indoor air filtration',
];

const CONCERN_OPTIONS = [
  { id: 'Winter smog & inversion', label: 'Winter Smog & Severe Inversion' },
  { id: 'Children & elderly respiratory health', label: 'Children & Elderly Health' },
  { id: 'Daily vehicular traffic exhaust', label: 'Roadside Traffic Exhaust' },
  { id: 'Indoor dust, mold & VOCs', label: 'Indoor Dust & Allergens' },
  { id: 'Industrial emissions', label: 'Industrial Emissions' },
  { id: 'Long-term climate resilience', label: 'Climate Resilience' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({ onLocationUpdated }) => {
  const { user, updateUserLocally } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'household' | 'lifestyle' | 'environmental'>('profile');

  // Form states - Profile
  const [fullName, setFullName] = useState<string>(user?.full_name || '');
  const [ageGroup, setAgeGroup] = useState<string>(user?.profile?.age_group || '18–35');
  const [city, setCity] = useState<string>(user?.profile?.city || 'New Delhi');
  const [state, setState] = useState<string>(user?.profile?.state || 'Delhi');
  const [country, setCountry] = useState<string>(user?.profile?.country || 'India');
  const [latitude, setLatitude] = useState<number | undefined>(user?.profile?.latitude ?? 28.6139);
  const [longitude, setLongitude] = useState<number | undefined>(user?.profile?.longitude ?? 77.2090);
  const [householdSize, setHouseholdSize] = useState<number>(user?.profile?.household_size || 1);

  // Location search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Form states - Household
  const [childrenCount, setChildrenCount] = useState<number>(user?.household?.children_count || 0);
  const [teenagersCount, setTeenagersCount] = useState<number>(user?.household?.teenagers_count || 0);
  const [adultsCount, setAdultsCount] = useState<number>(user?.household?.adults_count || 1);
  const [elderlyCount, setElderlyCount] = useState<number>(user?.household?.elderly_count || 0);

  // Form states - Lifestyle
  const [occupation, setOccupation] = useState<string>(user?.lifestyle?.occupation || 'Working professional');
  const [transportationMethod, setTransportationMethod] = useState<string>(user?.lifestyle?.transportation_method || 'Car');
  const [commuteDistance, setCommuteDistance] = useState<string>(user?.lifestyle?.commute_distance || '5–10 km');
  const [commuteTime, setCommuteTime] = useState<string>(user?.lifestyle?.commute_time || 'Morning rush (7–10 AM)');
  const [outdoorTime, setOutdoorTime] = useState<string>(user?.lifestyle?.outdoor_time || '1–2 hours');
  const [exerciseFrequency, setExerciseFrequency] = useState<string>(user?.lifestyle?.exercise_frequency || '3–5 days/week');

  // Form states - Environmental
  const [workEnvironment, setWorkEnvironment] = useState<string>(user?.lifestyle?.work_environment || 'Indoor');
  const [hasAirPurifier, setHasAirPurifier] = useState<boolean>(Boolean(user?.lifestyle?.has_air_purifier));
  const [sustainabilityInterests, setSustainabilityInterests] = useState<string[]>(
    user?.lifestyle?.sustainability_interests || ['Public transit & carpooling']
  );
  const [environmentalConcerns, setEnvironmentalConcerns] = useState<string[]>(
    user?.lifestyle?.environmental_concerns || ['Winter smog & inversion']
  );

  // Feedback states
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Sync state if user updates
  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      if (user.profile) {
        setAgeGroup(user.profile.age_group || '18–35');
        setCity(user.profile.city || 'New Delhi');
        setState(user.profile.state || 'Delhi');
        setCountry(user.profile.country || 'India');
        setLatitude(user.profile.latitude ?? 28.6139);
        setLongitude(user.profile.longitude ?? 77.2090);
        setHouseholdSize(user.profile.household_size || 1);
      }
      if (user.household) {
        setChildrenCount(user.household.children_count || 0);
        setTeenagersCount(user.household.teenagers_count || 0);
        setAdultsCount(user.household.adults_count || 1);
        setElderlyCount(user.household.elderly_count || 0);
      }
      if (user.lifestyle) {
        setOccupation(user.lifestyle.occupation || 'Working professional');
        setTransportationMethod(user.lifestyle.transportation_method || 'Car');
        setCommuteDistance(user.lifestyle.commute_distance || '5–10 km');
        setCommuteTime(user.lifestyle.commute_time || 'Morning rush (7–10 AM)');
        setOutdoorTime(user.lifestyle.outdoor_time || '1–2 hours');
        setExerciseFrequency(user.lifestyle.exercise_frequency || '3–5 days/week');
        setWorkEnvironment(user.lifestyle.work_environment || 'Indoor');
        setHasAirPurifier(Boolean(user.lifestyle.has_air_purifier));
        setSustainabilityInterests(user.lifestyle.sustainability_interests || []);
        setEnvironmentalConcerns(user.lifestyle.environmental_concerns || []);
      }
    }
  }, [user]);

  // Handle location search with debounce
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
        console.warn('Search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 300);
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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);
    setIsSaving(true);

    try {
      const res = await api.updateUserProfile({
        full_name: fullName,
        age_group: ageGroup,
        city,
        state,
        country,
        latitude,
        longitude,
        household_size: householdSize,
      });

      if (res.success && res.data) {
        updateUserLocally(res.data);
        setSaveSuccess('Profile and location details saved successfully.');
        if (onLocationUpdated && latitude && longitude) {
          onLocationUpdated({
            name: city,
            state,
            country,
            latitude,
            longitude,
            display_name: `${city}, ${state || ''}, ${country}`,
          });
        }
      }
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);
    setIsSaving(true);

    try {
      const res = await api.updateUserHousehold({
        children_count: childrenCount,
        teenagers_count: teenagersCount,
        adults_count: adultsCount,
        elderly_count: elderlyCount,
      });

      if (res.success && res.data && user) {
        const updated = {
          ...user,
          household: res.data,
          profile: user.profile
            ? { ...user.profile, household_size: res.data.total_count }
            : null,
        };
        updateUserLocally(updated);
        setHouseholdSize(res.data.total_count);
        setSaveSuccess('Household demographics updated successfully.');
      }
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update household.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveLifestyle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);
    setIsSaving(true);

    try {
      const res = await api.updateUserPreferences({
        occupation,
        transportation_method: transportationMethod,
        commute_distance: commuteDistance,
        commute_time: commuteTime,
        outdoor_time: outdoorTime,
        exercise_frequency: exerciseFrequency,
        work_environment: workEnvironment,
        has_air_purifier: hasAirPurifier,
        sustainability_interests: sustainabilityInterests,
        environmental_concerns: environmentalConcerns,
      });

      if (res.success && res.data && user) {
        updateUserLocally({
          ...user,
          lifestyle: res.data,
        });
        setSaveSuccess('Lifestyle and environmental preferences updated.');
      }
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update preferences.');
    } finally {
      setIsSaving(false);
    }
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Profile & Preferences</h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your personal account, household demographics, daily commuting patterns, and air quality preferences.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto pb-px">
        {[
          { id: 'profile', label: 'Personal & Location', icon: User },
          { id: 'household', label: 'Household Members', icon: Users },
          { id: 'lifestyle', label: 'Lifestyle & Commute', icon: Briefcase },
          { id: 'environmental', label: 'Environmental Concerns', icon: Leaf },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setSaveSuccess(null);
                setSaveError(null);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all whitespace-nowrap ${
                isActive
                  ? 'border-b-2 border-emerald-600 text-emerald-700 bg-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Alerts */}
      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {saveError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {/* TAB 1: PROFILE & LOCATION */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address (Account ID)</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 text-xs cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age Group</label>
              <select
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              >
                {AGE_GROUPS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Household Size</label>
              <input
                type="number"
                min="1"
                max="20"
                value={householdSize}
                onChange={(e) => setHouseholdSize(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Location details */}
          <div className="border-t border-slate-100 pt-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Primary City / Atmospheric Monitoring Station
            </label>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs mb-3">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold text-slate-800">{city}, {state}, {country}</span>
              <span className="text-slate-400">({latitude?.toFixed(4)}, {longitude?.toFixed(4)})</span>
            </div>

            <div className="relative">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search & change city (e.g. Pune, Jaipur, Kolkata)..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
                />
                {isSearching && <Loader2 className="w-4 h-4 animate-spin text-emerald-600 absolute right-3 top-2.5" />}
              </div>

              {searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-20 divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {searchResults.map((loc, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectLocation(loc)}
                      className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-emerald-50 flex items-center justify-between"
                    >
                      <span className="font-medium">{loc.display_name}</span>
                      <span className="text-[10px] text-slate-400">{loc.country}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Personal Details</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: HOUSEHOLD */}
      {activeTab === 'household' && (
        <form onSubmit={handleSaveHousehold} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
          <p className="text-xs text-slate-500">
            Specify the age demographics of family members residing in your home. This is used by the recommendation engine to calculate vulnerability scores.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-slate-800">Children (Below 12 yrs)</div>
                <div className="text-[10px] text-slate-400">High sensitivity to particulate matter</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChildrenCount(Math.max(0, childrenCount - 1))}
                  className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
                >
                  -
                </button>
                <span className="w-6 text-center text-xs font-bold">{childrenCount}</span>
                <button
                  type="button"
                  onClick={() => setChildrenCount(childrenCount + 1)}
                  className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-slate-800">Teenagers (12–17 yrs)</div>
                <div className="text-[10px] text-slate-400">Outdoor sports and commuting</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTeenagersCount(Math.max(0, teenagersCount - 1))}
                  className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
                >
                  -
                </button>
                <span className="w-6 text-center text-xs font-bold">{teenagersCount}</span>
                <button
                  type="button"
                  onClick={() => setTeenagersCount(teenagersCount + 1)}
                  className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-slate-800">Adults (18–60 yrs)</div>
                <div className="text-[10px] text-slate-400">Primary working members</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdultsCount(Math.max(0, adultsCount - 1))}
                  className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
                >
                  -
                </button>
                <span className="w-6 text-center text-xs font-bold">{adultsCount}</span>
                <button
                  type="button"
                  onClick={() => setAdultsCount(adultsCount + 1)}
                  className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-slate-800">Elderly (Above 60 yrs)</div>
                <div className="text-[10px] text-slate-400">Cardiovascular & respiratory precautions</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setElderlyCount(Math.max(0, elderlyCount - 1))}
                  className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
                >
                  -
                </button>
                <span className="w-6 text-center text-xs font-bold">{elderlyCount}</span>
                <button
                  type="button"
                  onClick={() => setElderlyCount(elderlyCount + 1)}
                  className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-500 font-medium">
              Total Household Count: <strong>{childrenCount + teenagersCount + adultsCount + elderlyCount}</strong>
            </span>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Household Data</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: LIFESTYLE & COMMUTE */}
      {activeTab === 'lifestyle' && (
        <form onSubmit={handleSaveLifestyle} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Occupation</label>
              <select
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              >
                {OCCUPATIONS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Commute Mode</label>
              <select
                value={transportationMethod}
                onChange={(e) => setTransportationMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              >
                {TRANSPORT_METHODS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Commute Distance</label>
              <select
                value={commuteDistance}
                onChange={(e) => setCommuteDistance(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              >
                {COMMUTE_DISTANCES.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Typical Commute Window</label>
              <select
                value={commuteTime}
                onChange={(e) => setCommuteTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              >
                {COMMUTE_TIMES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Outdoor Time</label>
              <select
                value={outdoorTime}
                onChange={(e) => setOutdoorTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              >
                {OUTDOOR_TIMES.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Exercise Frequency</label>
              <select
                value={exerciseFrequency}
                onChange={(e) => setExerciseFrequency(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              >
                {EXERCISE_FREQUENCIES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Lifestyle Habits</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: ENVIRONMENTAL */}
      {activeTab === 'environmental' && (
        <form onSubmit={handleSaveLifestyle} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work Environment</label>
              <select
                value={workEnvironment}
                onChange={(e) => setWorkEnvironment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Indoor">Indoor (Office/Home)</option>
                <option value="Outdoor">Outdoor</option>
                <option value="Mixed">Mixed (Fieldwork & Indoor)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Air Purifier at Home?</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setHasAirPurifier(true)}
                  className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold ${
                    hasAirPurifier
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  ✓ Yes, equipped
                </button>
                <button
                  type="button"
                  onClick={() => setHasAirPurifier(false)}
                  className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold ${
                    !hasAirPurifier
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  ✕ Not equipped
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Sustainability Interests</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUSTAINABILITY_OPTIONS.map((opt) => {
                const selected = sustainabilityInterests.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleInterest(opt)}
                    className={`p-2.5 rounded-xl border text-xs text-left flex items-center justify-between ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <span>{opt}</span>
                    {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Primary Environmental Concerns</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CONCERN_OPTIONS.map((c) => {
                const selected = environmentalConcerns.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleConcern(c.id)}
                    className={`p-2.5 rounded-xl border text-xs text-left flex items-center justify-between ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <span>{c.label}</span>
                    {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Environmental Preferences</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
