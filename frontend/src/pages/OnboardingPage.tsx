import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/common/Logo';
import { api } from '../services/api';
import { LocationItem, OnboardingPayload } from '../types';
import {
  User,
  Users,
  Briefcase,
  Leaf,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  MapPin,
  Search,
  Loader2,
  AlertCircle,
  Car,
  Sparkles,
  Edit3,
} from 'lucide-react';

interface OnboardingPageProps {
  onComplete: () => void;
}

const AGE_GROUPS = ['Below 12', '12–17', '18–35', '36–60', 'Above 60'];

const OCCUPATIONS = [
  'Student',
  'Working professional',
  'Work from home',
  'Homemaker',
  'Other',
];

const TRANSPORT_METHODS = [
  { id: 'Two-wheeler', label: 'Two-wheeler (Bike/Scooter)', icon: '🛵' },
  { id: 'Car', label: 'Car (Personal vehicle)', icon: '🚗' },
  { id: 'Public transportation', label: 'Public Transit (Metro/Bus)', icon: '🚌' },
  { id: 'Walking', label: 'Walking', icon: '🚶' },
  { id: 'Cycling', label: 'Cycling', icon: '🚲' },
  { id: 'Other', label: 'Other', icon: '⚡' },
];

const COMMUTE_DISTANCES = ['Below 5 km', '5–10 km', '10–20 km', 'Above 20 km'];
const OUTDOOR_TIMES = ['Below 1 hour', '1–2 hours', '2–4 hours', 'Above 4 hours'];
const EXERCISE_FREQUENCIES = ['Daily', '3–5 days/week', '1–2 days/week', 'Rarely/Never'];
const COMMUTE_TIMES = [
  'Morning rush (7–10 AM)',
  'Midday (10 AM–4 PM)',
  'Evening rush (4–8 PM)',
  'Late night (After 8 PM)',
  'Flexible / None',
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
  { id: 'Winter smog & inversion', label: 'Winter Smog & Severe Inversion', desc: 'Seasonal particulate spikes and hazardous haze' },
  { id: 'Children & elderly respiratory health', label: 'Vulnerable Family Members', desc: 'Asthma, bronchitis, or elderly cardiovascular safety' },
  { id: 'Daily vehicular traffic exhaust', label: 'Roadside & Traffic Exhaust', desc: 'Exposure during daily peak-hour commuting' },
  { id: 'Indoor dust, mold & VOCs', label: 'Indoor Dust & Chemical Fumes', desc: 'Cooking smoke, incense, and stagnant air' },
  { id: 'Industrial emissions', label: 'Industrial Emissions & Dust', desc: 'Factory fumes, construction, and power plants' },
  { id: 'Long-term climate resilience', label: 'Climate Resilience', desc: 'Long-term environmental impact & carbon footprint' },
];

export const OnboardingPage: React.FC<OnboardingPageProps> = ({ onComplete }) => {
  const { user, submitOnboarding } = useAuth();

  // Wizard Step (1 to 5)
  const [step, setStep] = useState<number>(1);

  // Step 1: Basic Information
  const [fullName, setFullName] = useState<string>(user?.full_name || '');
  const [ageGroup, setAgeGroup] = useState<string>('18–35');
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

  // Step 2: Household Composition
  const [childrenCount, setChildrenCount] = useState<number>(0);
  const [teenagersCount, setTeenagersCount] = useState<number>(0);
  const [adultsCount, setAdultsCount] = useState<number>(1);
  const [elderlyCount, setElderlyCount] = useState<number>(0);

  // Step 3: Lifestyle & Transportation
  const [occupation, setOccupation] = useState<string>('Working professional');
  const [transportationMethod, setTransportationMethod] = useState<string>('Car');
  const [commuteDistance, setCommuteDistance] = useState<string>('5–10 km');
  const [outdoorTime, setOutdoorTime] = useState<string>('1–2 hours');
  const [exerciseFrequency, setExerciseFrequency] = useState<string>('3–5 days/week');
  const [commuteTime, setCommuteTime] = useState<string>('Morning rush (7–10 AM)');

  // Step 4: Environmental Preferences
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

  // General state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Keep household size synced when member counters change
  const totalMembers = childrenCount + teenagersCount + adultsCount + elderlyCount;

  // Search locations with debounce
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

  // Step Navigation & Validation
  const handleNext = () => {
    setErrorMessage(null);

    if (step === 1) {
      if (!fullName.trim()) {
        setErrorMessage('Please enter your full name.');
        return;
      }
      if (!selectedLocation) {
        setErrorMessage('Please select your city location.');
        return;
      }
      if (householdSize < 1) {
        setErrorMessage('Household size must be at least 1.');
        return;
      }
      // If user hasn't adjusted step 2 yet, initialize adults to householdSize
      if (adultsCount === 1 && totalMembers === 1 && householdSize > 1) {
        setAdultsCount(householdSize);
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (totalMembers !== householdSize) {
        setErrorMessage(
          `Household members total (${totalMembers}) does not match your entered household size (${householdSize}). Please adjust the counts or update your household size.`
        );
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (!occupation) {
        setErrorMessage('Please select your occupation.');
        return;
      }
      if (!transportationMethod) {
        setErrorMessage('Please select your primary transportation method.');
        return;
      }
      setStep(4);
      return;
    }

    if (step === 4) {
      if (environmentalConcerns.length === 0) {
        setErrorMessage('Please select at least one environmental concern.');
        return;
      }
      setStep(5);
      return;
    }
  };

  const handleBack = () => {
    setErrorMessage(null);
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleFinalSubmit = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);

    const payload: OnboardingPayload = {
      basic_info: {
        full_name: fullName.trim(),
        age_group: ageGroup,
        city: selectedLocation.name,
        state: selectedLocation.state,
        country: selectedLocation.country || 'India',
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        household_size: householdSize,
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
      await submitOnboarding(payload);
      onComplete();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save onboarding profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const STEPS_META = [
    { num: 1, label: 'Basic Info', icon: User },
    { num: 2, label: 'Household', icon: Users },
    { num: 3, label: 'Lifestyle', icon: Briefcase },
    { num: 4, label: 'Preferences', icon: Leaf },
    { num: 5, label: 'Review', icon: CheckCircle2 },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="max-w-2xl mx-auto w-full text-center mb-6">
        <div className="inline-block mb-3">
          <Logo size="md" showTagline={true} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Personalize Your Clean Air Experience
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
          Help PavitraAir tailor real-time pollution warnings, commute routes, and indoor purification advice to your lifestyle.
        </p>

        {/* Progress Stepper Bar */}
        <div className="mt-6 flex items-center justify-between relative max-w-md mx-auto px-4">
          <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-slate-200 -z-0" />
          <div
            className="absolute left-6 top-1/2 -translate-y-1/2 h-1 bg-emerald-600 transition-all duration-300 -z-0"
            style={{ width: `${((step - 1) / 4) * 85}%` }}
          />

          {STEPS_META.map((s) => {
            const Icon = s.icon;
            const isDone = step > s.num;
            const isCurrent = step === s.num;
            return (
              <div key={s.num} className="flex flex-col items-center relative z-10">
                <button
                  type="button"
                  onClick={() => s.num < step && setStep(s.num)}
                  disabled={s.num > step}
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    isDone
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : isCurrent
                      ? 'bg-white border-2 border-emerald-600 text-emerald-700 shadow-sm ring-4 ring-emerald-50'
                      : 'bg-white border border-slate-300 text-slate-400'
                  }`}
                  aria-label={`Step ${s.num}: ${s.label}`}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </button>
                <span
                  className={`mt-1.5 text-[11px] font-medium hidden sm:block ${
                    isCurrent ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Form Container */}
      <div className="max-w-2xl mx-auto w-full bg-white rounded-2xl shadow-card border border-slate-200/80 p-6 sm:p-8">
        {errorMessage && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* ===================================================== */}
        {/* STEP 1: BASIC INFORMATION */}
        {/* ===================================================== */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Step 1 of 5</span>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">Basic Information</h2>
              <p className="text-xs text-slate-500">Your profile details and primary living location</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Age Group</label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {AGE_GROUPS.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setAgeGroup(grp)}
                    className={`py-2 px-3 rounded-xl border text-xs font-medium text-center transition-all ${
                      ageGroup === grp
                        ? 'border-emerald-600 bg-emerald-50/80 text-emerald-800 font-semibold shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>
            </div>

            {/* City Location Search */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                City / Location <span className="text-slate-400 font-normal">(Used for live AQI & forecasts)</span>
              </label>

              <div className="relative">
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium text-slate-800 flex-1 truncate">
                    {selectedLocation.display_name || `${selectedLocation.name}, ${selectedLocation.state}`}
                  </span>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                    Selected
                  </span>
                </div>

                <div className="mt-2 relative">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Change location: Type city name (e.g. Bengaluru, Mumbai, Delhi)..."
                      className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                    {isSearchingLocation && (
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-600 absolute right-3 top-2.5" />
                    )}
                  </div>

                  {showLocationDropdown && searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-20 overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto">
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
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">Total Household Size</label>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                  {householdSize} {householdSize === 1 ? 'person' : 'people'}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="12"
                value={householdSize}
                onChange={(e) => setHouseholdSize(parseInt(e.target.value, 10))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>1 (Solo)</span>
                <span>4 (Family)</span>
                <span>8+ (Joint family)</span>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================== */}
        {/* STEP 2: HOUSEHOLD INFORMATION */}
        {/* ===================================================== */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Step 2 of 5</span>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">Household Demographics</h2>
              <p className="text-xs text-slate-500">
                Children and elderly family members are significantly more vulnerable to fine particulate smog ($PM_{2.5}$).
              </p>
            </div>

            {/* Validation Notice Banner */}
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                totalMembers === householdSize
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 shrink-0" />
                <span>
                  Members entered: <strong>{totalMembers}</strong> / Total household: <strong>{householdSize}</strong>
                </span>
              </div>
              {totalMembers === householdSize ? (
                <span className="text-[10px] font-bold bg-emerald-200/80 text-emerald-900 px-2 py-0.5 rounded-full">
                  ✓ Matched
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setHouseholdSize(totalMembers)}
                  className="text-[10px] font-bold underline cursor-pointer hover:text-amber-900"
                >
                  Update size to {totalMembers}
                </button>
              )}
            </div>

            <div className="space-y-3.5">
              {/* Children below 12 */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300">
                <div>
                  <div className="font-semibold text-xs text-slate-800">Children (Below 12 yrs)</div>
                  <div className="text-[11px] text-slate-500">Highest lung vulnerability during smog inversions</div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setChildrenCount(Math.max(0, childrenCount - 1))}
                    className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
                  >
                    -
                  </button>
                  <span className="w-6 text-center font-bold text-xs text-slate-800">{childrenCount}</span>
                  <button
                    type="button"
                    onClick={() => setChildrenCount(childrenCount + 1)}
                    className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Teenagers 12-17 */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300">
                <div>
                  <div className="font-semibold text-xs text-slate-800">Teenagers (12–17 yrs)</div>
                  <div className="text-[11px] text-slate-500">School transit, sports, and outdoor activities</div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTeenagersCount(Math.max(0, teenagersCount - 1))}
                    className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
                  >
                    -
                  </button>
                  <span className="w-6 text-center font-bold text-xs text-slate-800">{teenagersCount}</span>
                  <button
                    type="button"
                    onClick={() => setTeenagersCount(teenagersCount + 1)}
                    className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Adults 18-60 */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300">
                <div>
                  <div className="font-semibold text-xs text-slate-800">Adults (18–60 yrs)</div>
                  <div className="text-[11px] text-slate-500">Working commuters and daily errands</div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAdultsCount(Math.max(0, adultsCount - 1))}
                    className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
                  >
                    -
                  </button>
                  <span className="w-6 text-center font-bold text-xs text-slate-800">{adultsCount}</span>
                  <button
                    type="button"
                    onClick={() => setAdultsCount(adultsCount + 1)}
                    className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Elderly above 60 */}
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300">
                <div>
                  <div className="font-semibold text-xs text-slate-800">Elderly (Above 60 yrs)</div>
                  <div className="text-[11px] text-slate-500">Cardiovascular & morning walk smog advisories</div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setElderlyCount(Math.max(0, elderlyCount - 1))}
                    className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
                  >
                    -
                  </button>
                  <span className="w-6 text-center font-bold text-xs text-slate-800">{elderlyCount}</span>
                  <button
                    type="button"
                    onClick={() => setElderlyCount(elderlyCount + 1)}
                    className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================== */}
        {/* STEP 3: LIFESTYLE & TRANSPORTATION */}
        {/* ===================================================== */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Step 3 of 5</span>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">Lifestyle & Commute</h2>
              <p className="text-xs text-slate-500">Your daily routine and exposure patterns</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Occupation</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {OCCUPATIONS.map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => setOccupation(occ)}
                    className={`py-2 px-3 rounded-xl border text-xs font-medium text-left transition-all ${
                      occupation === occ
                        ? 'border-emerald-600 bg-emerald-50/80 text-emerald-800 font-semibold shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {occ}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Primary Commute Mode</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TRANSPORT_METHODS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTransportationMethod(t.id)}
                    className={`p-2.5 rounded-xl border text-xs font-medium text-left flex items-center gap-2 transition-all ${
                      transportationMethod === t.id
                        ? 'border-emerald-600 bg-emerald-50/80 text-emerald-800 font-semibold shadow-xs'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-base">{t.icon}</span>
                    <span className="truncate">{t.id}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Daily Commute Distance</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Typical Commute Window</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Average Daily Outdoor Time</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Exercise Frequency</label>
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
          </div>
        )}

        {/* ===================================================== */}
        {/* STEP 4: ENVIRONMENTAL PREFERENCES */}
        {/* ===================================================== */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Step 4 of 5</span>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">Environmental Preferences</h2>
              <p className="text-xs text-slate-500">Your indoor environment setup and sustainability concerns</p>
            </div>

            {/* Work environment & Air purifier */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Primary Work Environment</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Indoor', 'Outdoor', 'Mixed'].map((env) => (
                    <button
                      key={env}
                      type="button"
                      onClick={() => setWorkEnvironment(env)}
                      className={`py-2 px-3 rounded-xl border text-xs font-medium text-center transition-all ${
                        workEnvironment === env
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {env}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Air Purifier at Home?</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHasAirPurifier(true)}
                    className={`py-2 px-3 rounded-xl border text-xs font-medium text-center transition-all ${
                      hasAirPurifier
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    ✓ Yes, equipped
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasAirPurifier(false)}
                    className={`py-2 px-3 rounded-xl border text-xs font-medium text-center transition-all ${
                      !hasAirPurifier
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    ✕ No purifier
                  </button>
                </div>
              </div>
            </div>

            {/* Sustainability Interests */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Sustainability Interests <span className="text-slate-400 font-normal">(Select all that apply)</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUSTAINABILITY_OPTIONS.map((opt) => {
                  const selected = sustainabilityInterests.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleInterest(opt)}
                      className={`p-2.5 rounded-xl border text-xs text-left flex items-center justify-between transition-all ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50/70 text-emerald-800 font-semibold shadow-xs'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{opt}</span>
                      {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Environmental Concerns */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Primary Environmental Concerns <span className="text-slate-400 font-normal">(Select all that apply)</span>
              </label>
              <div className="space-y-2">
                {CONCERN_OPTIONS.map((c) => {
                  const selected = environmentalConcerns.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleConcern(c.id)}
                      className={`w-full p-3 rounded-xl border text-left flex items-start justify-between transition-all ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900 shadow-xs'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold">{c.label}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{c.desc}</div>
                      </div>
                      {selected && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ===================================================== */}
        {/* STEP 5: PROFILE REVIEW */}
        {/* ===================================================== */}
        {step === 5 && (
          <div className="space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Step 5 of 5</span>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">Profile Review</h2>
              <p className="text-xs text-slate-500">
                Please verify your details before activating your personalized PavitraAir dashboard.
              </p>
            </div>

            {/* Summary Cards */}
            <div className="space-y-3 text-xs">
              {/* Demographics Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2.5">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Basic Details & Location</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-700">
                  <div><strong>Name:</strong> {fullName}</div>
                  <div><strong>Age Group:</strong> {ageGroup}</div>
                  <div><strong>Location:</strong> {selectedLocation.display_name}</div>
                  <div><strong>Household Size:</strong> {householdSize} members</div>
                </div>
              </div>

              {/* Household Composition */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2.5">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Household Breakdown ({totalMembers} members)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700">
                  <div>Children (&lt;12): <strong>{childrenCount}</strong></div>
                  <div>Teens (12–17): <strong>{teenagersCount}</strong></div>
                  <div>Adults (18–60): <strong>{adultsCount}</strong></div>
                  <div>Elderly (&gt;60): <strong>{elderlyCount}</strong></div>
                </div>
              </div>

              {/* Lifestyle & Commute */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2.5">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Lifestyle & Commuting</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-700">
                  <div><strong>Occupation:</strong> {occupation}</div>
                  <div><strong>Commute Mode:</strong> {transportationMethod}</div>
                  <div><strong>Distance:</strong> {commuteDistance}</div>
                  <div><strong>Commute Window:</strong> {commuteTime}</div>
                  <div><strong>Outdoor Time:</strong> {outdoorTime}</div>
                  <div><strong>Exercise:</strong> {exerciseFrequency}</div>
                </div>
              </div>

              {/* Environmental & Air Purifier */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2.5">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Environmental Preferences</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                </div>
                <div className="space-y-1.5 text-slate-700">
                  <div><strong>Work Environment:</strong> {workEnvironment}</div>
                  <div><strong>Air Purifier:</strong> {hasAirPurifier ? 'Equipped at home' : 'Not equipped'}</div>
                  <div>
                    <strong>Concerns:</strong> {environmentalConcerns.join(', ') || 'None selected'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Buttons / Navigation Actions */}
        <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all"
            >
              Continue <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs flex items-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving Profile...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-emerald-200" /> Complete Setup & Launch Dashboard
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 text-center text-[11px] text-slate-400">
        PavitraAir Privacy Promise: We only use your lifestyle data to synthesize hyper-local air quality advice.
      </div>
    </div>
  );
};
