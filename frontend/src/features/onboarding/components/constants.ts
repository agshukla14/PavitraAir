import { LocationItem, OnboardingPayload } from '@/shared/types';

export const AGE_GROUPS = ['Below 12', '12–17', '18–35', '36–60', 'Above 60'];

export const OCCUPATIONS = [
  'Student',
  'Working professional',
  'Work from home',
  'Homemaker',
  'Other',
];

export const TRANSPORT_METHODS = [
  { id: 'Two-wheeler', label: 'Two-wheeler (Bike/Scooter)', icon: '🛵' },
  { id: 'Car', label: 'Car (Personal vehicle)', icon: '🚗' },
  { id: 'Public transportation', label: 'Public Transit (Metro/Bus)', icon: '🚌' },
  { id: 'Walking', label: 'Walking', icon: '🚶' },
  { id: 'Cycling', label: 'Cycling', icon: '🚲' },
  { id: 'Other', label: 'Other', icon: '⚡' },
];

export const COMMUTE_DISTANCES = ['Below 5 km', '5–10 km', '10–20 km', 'Above 20 km'];
export const OUTDOOR_TIMES = ['Below 1 hour', '1–2 hours', '2–4 hours', 'Above 4 hours'];
export const EXERCISE_FREQUENCIES = ['Daily', '3–5 days/week', '1–2 days/week', 'Rarely/Never'];
export const COMMUTE_TIMES = [
  'Morning rush (7–10 AM)',
  'Midday (10 AM–4 PM)',
  'Evening rush (4–8 PM)',
  'Late night (After 8 PM)',
  'Flexible / None',
];

export const SUSTAINABILITY_OPTIONS = [
  'Electric vehicles (EVs)',
  'Public transit & carpooling',
  'Solar & clean household energy',
  'Reducing plastic & household waste',
  'Tree planting & urban greening',
  'Home indoor air filtration',
];

export const CONCERN_OPTIONS = [
  { id: 'Winter smog & inversion', label: 'Winter Smog & Severe Inversion', desc: 'Seasonal particulate spikes and hazardous haze' },
  { id: 'Children & elderly respiratory health', label: 'Vulnerable Family Members', desc: 'Asthma, bronchitis, or elderly cardiovascular safety' },
  { id: 'Daily vehicular traffic exhaust', label: 'Roadside & Traffic Exhaust', desc: 'Exposure during daily peak-hour commuting' },
  { id: 'Indoor dust, mold & VOCs', label: 'Indoor Dust & Chemical Fumes', desc: 'Cooking smoke, incense, and stagnant air' },
  { id: 'Industrial emissions', label: 'Industrial Emissions & Dust', desc: 'Factory fumes, construction, and power plants' },
  { id: 'Long-term climate resilience', label: 'Climate Resilience', desc: 'Long-term environmental impact & carbon footprint' },
];

export interface OnboardingState {
  fullName: string;
  ageGroup: string;
  selectedLocation: LocationItem;
  householdSize: number;
  childrenCount: number;
  teenagersCount: number;
  adultsCount: number;
  elderlyCount: number;
  occupation: string;
  transportationMethod: string;
  commuteDistance: string;
  outdoorTime: string;
  exerciseFrequency: string;
  commuteTime: string;
  workEnvironment: string;
  hasAirPurifier: boolean;
  sustainabilityInterests: string[];
  environmentalConcerns: string[];
}

export function buildOnboardingPayload(s: OnboardingState): OnboardingPayload {
  return {
    basic_info: {
      full_name: s.fullName.trim(),
      age_group: s.ageGroup,
      city: s.selectedLocation.name,
      state: s.selectedLocation.state,
      country: s.selectedLocation.country || 'India',
      latitude: s.selectedLocation.latitude,
      longitude: s.selectedLocation.longitude,
      household_size: s.householdSize,
    },
    household: {
      children_count: s.childrenCount,
      teenagers_count: s.teenagersCount,
      adults_count: s.adultsCount,
      elderly_count: s.elderlyCount,
    },
    lifestyle: {
      occupation: s.occupation,
      transportation_method: s.transportationMethod,
      commute_distance: s.commuteDistance,
      outdoor_time: s.outdoorTime,
      exercise_frequency: s.exerciseFrequency,
      commute_time: s.commuteTime,
    },
    environmental: {
      work_environment: s.workEnvironment,
      has_air_purifier: s.hasAirPurifier,
      sustainability_interests: s.sustainabilityInterests,
      environmental_concerns: s.environmentalConcerns,
    },
  };
}
