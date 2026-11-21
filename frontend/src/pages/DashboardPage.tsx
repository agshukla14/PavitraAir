import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { Sidebar, SidebarTab } from '../components/common/Sidebar';
import { AqiCard } from '../components/dashboard/AqiCard';
import { WeatherCard } from '../components/dashboard/WeatherCard';
import { DailyInsightCard } from '../components/dashboard/DailyInsightCard';
import { RecommendationsSection } from '../components/dashboard/RecommendationsSection';
import { CleanAirGoalsCard } from '../components/dashboard/CleanAirGoalsCard';
import { WeeklyAqiChart } from '../components/dashboard/WeeklyAqiChart';
import { PollutionAlertBanner } from '../components/dashboard/PollutionAlertBanner';
import { LocationSearchModal } from '../components/dashboard/LocationSearchModal';
import { PlaceholderViews } from './PlaceholderViews';
import { DEMO_RECOMMENDATIONS, DEMO_CLEAN_AIR_GOALS } from '../services/mockData';
import { useAuth } from '../context/AuthContext';

// Dynamic code-splitting for heavy modules
const AirQualityChat = lazy(() =>
  import('../components/dashboard/AirQualityChat').then((m) => ({ default: m.AirQualityChat }))
);
const DailyActionPlanner = lazy(() =>
  import('../components/dashboard/DailyActionPlanner').then((m) => ({ default: m.DailyActionPlanner }))
);
const IndoorAirOptimizer = lazy(() =>
  import('../components/dashboard/IndoorAirOptimizer').then((m) => ({ default: m.IndoorAirOptimizer }))
);
const ImpactTracker = lazy(() =>
  import('../components/dashboard/ImpactTracker').then((m) => ({ default: m.ImpactTracker }))
);
const WhatIfSimulator = lazy(() =>
  import('../components/dashboard/WhatIfSimulator').then((m) => ({ default: m.WhatIfSimulator }))
);
const CommunityChallenges = lazy(() =>
  import('../components/dashboard/CommunityChallenges').then((m) => ({ default: m.CommunityChallenges }))
);
const SettingsView = lazy(() =>
  import('../components/dashboard/SettingsView').then((m) => ({ default: m.SettingsView }))
);

const ModuleLoadingSkeleton: React.FC = () => (
  <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading module content">
    <div className="h-28 bg-white rounded-3xl border border-slate-200/80 p-6 flex justify-between items-center shadow-xs">
      <div className="space-y-3">
        <div className="h-6 w-60 bg-slate-200 rounded-lg" />
        <div className="h-4 w-96 bg-slate-100 rounded-lg" />
      </div>
      <div className="h-10 w-28 bg-slate-200 rounded-xl" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-2xs">
          <div className="h-4 w-28 bg-slate-200 rounded" />
          <div className="h-7 w-20 bg-slate-300 rounded" />
        </div>
      ))}
    </div>
    <div className="h-72 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs" />
  </div>
);
import {
  AirQualityData,
  WeatherData,
  WeeklyAqiPoint,
  LocationItem,
  BackendHealth,
  RecommendationItem,
} from '../types';
import { api } from '../services/api';
import {
  MapPin,
  Calendar,
  Bell,
  Menu,
  RotateCw,
  AlertTriangle,
  Loader2,
  Search,
  ExternalLink,
  ShieldAlert,
  LogOut,
  Settings as SettingsIcon,
  Briefcase,
  Car,
  Users,
  CheckCircle2,
} from 'lucide-react';

interface DashboardPageProps {
  onNavigateLanding: () => void;
}

const DEFAULT_LOCATION: LocationItem = {
  name: 'New Delhi',
  state: 'Delhi',
  country: 'India',
  country_code: 'IN',
  latitude: 28.6139,
  longitude: 77.2090,
  display_name: 'New Delhi, Delhi, India',
};

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigateLanding }) => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<SidebarTab>('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Initialize selected location with user's saved profile if available
  const [selectedLocation, setSelectedLocation] = useState<LocationItem>(() => {
    if (user?.profile?.latitude && user?.profile?.longitude && user?.profile?.city) {
      return {
        name: user.profile.city,
        state: user.profile.state || '',
        country: user.profile.country || 'India',
        latitude: user.profile.latitude,
        longitude: user.profile.longitude,
        display_name: `${user.profile.city}${user.profile.state ? ', ' + user.profile.state : ''}, ${user.profile.country || 'India'}`,
      };
    }
    return DEFAULT_LOCATION;
  });

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Live environmental data states
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [timelinePoints, setTimelinePoints] = useState<WeeklyAqiPoint[]>([]);

  // Phase 4: Personalized GenAI Recommendations
  const [personalizedRecs, setPersonalizedRecs] = useState<RecommendationItem[]>([]);
  const [recsSource, setRecsSource] = useState<string>('rule_based_fallback');
  const [aiSummary, setAiSummary] = useState<string | undefined>(undefined);
  const [isRecsLoading, setIsRecsLoading] = useState<boolean>(false);
  const [isRecsRefreshing, setIsRecsRefreshing] = useState<boolean>(false);
  const [recsLimitations, setRecsLimitations] = useState<string[]>([]);

  // Telemetry fetching and status
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [backendHealth, setBackendHealth] = useState<BackendHealth | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // Dynamic greeting based on current local hour
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  // Initials for avatar
  const initials = user?.full_name
    ? user.full_name.trim().includes(' ')
      ? user.full_name
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      : user.full_name.trim().slice(0, 2).toUpperCase()
    : 'AY';

  // Sync selected location when user profile changes
  useEffect(() => {
    if (user?.profile?.latitude && user?.profile?.longitude && user?.profile?.city) {
      setSelectedLocation({
        name: user.profile.city,
        state: user.profile.state || '',
        country: user.profile.country || 'India',
        latitude: user.profile.latitude,
        longitude: user.profile.longitude,
        display_name: `${user.profile.city}${user.profile.state ? ', ' + user.profile.state : ''}, ${user.profile.country || 'India'}`,
      });
    }
  }, [user?.profile?.city, user?.profile?.latitude, user?.profile?.longitude, user?.profile?.state, user?.profile?.country]);

  // Ping backend health
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const health = await api.getHealth();
        setBackendHealth(health);
      } catch (err) {
        console.warn('Backend ping failed:', err);
      }
    };
    checkHealth();
  }, []);

  // Fetch real-time environmental telemetry from Open-Meteo via backend
  const fetchEnvironmentalData = useCallback(async (loc: LocationItem, refreshOnly = false) => {
    if (refreshOnly) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      // 1. Fetch current Air Quality
      const aqResponse = await api.getCurrentAirQuality({
        latitude: loc.latitude,
        longitude: loc.longitude,
        location: loc.name,
      });

      if (!aqResponse.success || !aqResponse.data) {
        throw new Error(aqResponse.message || 'Unable to retrieve air quality data.');
      }
      setAirQuality(aqResponse.data);

      // 2. Fetch current Weather
      try {
        const weatherResponse = await api.getCurrentWeather(loc.latitude, loc.longitude);
        if (weatherResponse.data) {
          setWeather(weatherResponse.data);
        }
      } catch (wErr) {
        console.warn('Weather fetch warning:', wErr);
      }

      // 3. Fetch past history & upcoming forecast for timeline chart
      try {
        const [histRes, fcRes] = await Promise.all([
          api.getAirQualityHistory(loc.latitude, loc.longitude, 2),
          api.getAirQualityForecast(loc.latitude, loc.longitude, 2),
        ]);

        const points: WeeklyAqiPoint[] = [];

        // Add recent past hours (sample every 3 hours for clean layout)
        if (histRes.data?.hourly) {
          const pastItems = histRes.data.hourly;
          for (let i = 0; i < pastItems.length; i += 3) {
            const item = pastItems[i];
            if (item.us_aqi !== null && item.us_aqi !== undefined) {
              const dateObj = new Date(item.time);
              const dayStr = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
              const timeStr = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
              points.push({
                day: `${dayStr} ${timeStr}`,
                time: item.time,
                aqi: item.us_aqi,
                pm25: item.pm25 || 0,
                pm10: item.pm10 || 0,
                category: item.category || 'Moderate',
                isForecast: false,
              });
            }
          }
        }

        // Add upcoming forecast hours
        if (fcRes.data?.hourly) {
          const fcItems = fcRes.data.hourly;
          for (let i = 0; i < fcItems.length; i += 3) {
            const item = fcItems[i];
            if (item.us_aqi !== null && item.us_aqi !== undefined) {
              const dateObj = new Date(item.time);
              const dayStr = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
              const timeStr = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
              points.push({
                day: `${dayStr} ${timeStr}`,
                time: item.time,
                aqi: item.us_aqi,
                pm25: item.pm25 || 0,
                pm10: item.pm10 || 0,
                category: item.category || 'Moderate',
                isForecast: true,
              });
            }
          }
        }

        if (points.length > 0) {
          setTimelinePoints(points);
        }
      } catch (trendErr) {
        console.warn('Hourly trends fetch warning:', trendErr);
      }
    } catch (err: any) {
      console.error('Error fetching environmental telemetry:', err);
      setErrorMessage(
        err.message || 'Could not connect to environmental data servers. Please check your network.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Fetch personalized recommendations
  const fetchRecommendations = useCallback(
    async (loc: LocationItem, isRefresh = false) => {
      if (isRefresh) {
        setIsRecsRefreshing(true);
      } else {
        setIsRecsLoading(true);
      }
      try {
        const res = await api.getPersonalizedRecommendations({
          latitude: loc.latitude,
          longitude: loc.longitude,
          location: loc.name,
        });
        if (res.data) {
          setPersonalizedRecs(res.data.recommendations || []);
          setRecsSource(res.data.generation_source || 'rule_based_fallback');
          setAiSummary(res.data.summary);
          setRecsLimitations(res.data.limitations || []);
        }
      } catch (err) {
        console.warn('Personalized recommendations fetch failed, falling back:', err);
      } finally {
        setIsRecsLoading(false);
        setIsRecsRefreshing(false);
      }
    },
    []
  );

  // Initial fetch and on location change
  useEffect(() => {
    fetchEnvironmentalData(selectedLocation);
    fetchRecommendations(selectedLocation);
  }, [selectedLocation, fetchEnvironmentalData, fetchRecommendations]);

  const handleLogout = async () => {
    await logout();
    onNavigateLanding();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNavigateLanding={onNavigateLanding}
        backendConnected={backendHealth?.status === 'healthy'}
        user={user}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-72">
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Greeting & Date */}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>
                  {getGreeting()}, {user?.full_name ? user.full_name.split(' ')[0] : 'User'}
                </span>
                <span className="hidden sm:inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
              </h2>
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{formattedDate}</span>
              </div>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Functional Location Selector Button */}
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              aria-label={`Current monitoring location: ${selectedLocation.name}. Click to search or change location.`}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer max-w-[200px] sm:max-w-[240px] focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
              title="Click to search or change monitoring location"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">{selectedLocation.name}</span>
              <Search className="w-3 h-3 text-slate-400 shrink-0 ml-0.5" />
            </button>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => fetchEnvironmentalData(selectedLocation, true)}
              disabled={isLoading || isRefreshing}
              aria-label="Refresh environmental telemetry readings"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
              title="Refresh telemetry readings"
            >
              <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
            </button>

            {/* Notification Bell with Dropdown */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Environmental alerts"
              >
                <Bell className="w-5 h-5" />
                {airQuality && airQuality.aqi > 100 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-orange-500 rounded-full ring-2 ring-white"></span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-50 text-xs space-y-3 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="font-bold text-slate-800">Atmospheric Alerts</span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                      Open-Meteo Feed
                    </span>
                  </div>

                  <div className="space-y-2">
                    {airQuality && (
                      <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-900 space-y-1">
                        <span className="font-bold block text-[11px]">
                          {airQuality.category} (US AQI {airQuality.aqi})
                        </span>
                        <p className="text-[11px] text-amber-800">
                          {airQuality.category_meta?.alert || 'Monitor conditions before outdoor workouts.'}
                        </p>
                      </div>
                    )}

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 space-y-1">
                      <span className="font-bold block text-[11px]">US AQI Standard Disclaimer</span>
                      <p className="text-[11px] text-slate-500">
                        Index is calculated using US EPA breakpoints, not CPCB National AQI.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setNotificationsOpen(false)}
                    className="w-full text-center py-1.5 text-[11px] text-slate-400 hover:text-slate-700 font-medium cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>

            {/* User Profile Avatar & Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow-xs hover:ring-2 hover:ring-emerald-400 transition-all cursor-pointer"
                aria-label="User account menu"
              >
                {initials}
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 text-xs animate-in fade-in slide-in-from-top-2">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <div className="font-bold text-slate-900 truncate">{user?.full_name || 'User Account'}</div>
                    <div className="text-[11px] text-slate-400 truncate">{user?.email || 'Authenticated User'}</div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('settings');
                        setProfileDropdownOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2 cursor-pointer"
                    >
                      <SettingsIcon className="w-3.5 h-3.5 text-slate-500" />
                      <span>Profile & Settings</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        handleLogout();
                      }}
                      className="w-full px-3 py-2 text-left text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-rose-500" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content Body */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'dashboard' ? (
            <>
              {/* Personalized Profile Summary Strip */}
              {user && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block font-medium">Occupation</span>
                      <span className="font-semibold text-slate-800 truncate block">
                        {user.lifestyle?.occupation || 'Not configured'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                      <Car className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block font-medium">Commute Mode</span>
                      <span className="font-semibold text-slate-800 truncate block">
                        {user.lifestyle?.transportation_method || 'Not configured'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block font-medium">Household</span>
                      <span className="font-semibold text-slate-800 truncate block">
                        {user.profile?.household_size || 1} {user.profile?.household_size === 1 ? 'member' : 'members'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block font-medium">Lifestyle Profile</span>
                      <span className="font-semibold text-teal-800 truncate block">
                        {user.profile?.onboarding_completed ? 'Fully Configured' : 'Setup Incomplete'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Error State Banner with Retry */}
              {errorMessage && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-rose-800 text-xs">
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                    <div>
                      <span className="font-bold block text-sm">Failed to retrieve live data</span>
                      <p className="text-rose-700 mt-0.5">{errorMessage}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => fetchEnvironmentalData(selectedLocation)}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 active:scale-95 transition-all shrink-0 cursor-pointer"
                  >
                    Retry Connection
                  </button>
                </div>
              )}

              {/* Station Identity & Transparency Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="font-bold text-slate-900">
                    Station: {selectedLocation.display_name || selectedLocation.name}
                  </span>
                  <span className="text-slate-400 hidden sm:inline">•</span>
                  <span className="text-slate-500 hidden sm:inline">
                    ({selectedLocation.latitude.toFixed(3)}°N, {selectedLocation.longitude.toFixed(3)}°E)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsLocationModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1 rounded-lg border border-emerald-200 transition-colors cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Change Station</span>
                  </button>
                </div>
              </div>

              {/* Loading Skeleton */}
              {isLoading && !airQuality && (
                <div className="py-16 flex flex-col items-center justify-center text-slate-500 text-sm gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                  <span className="font-medium">
                    Retrieving real-time atmospheric data from Open-Meteo...
                  </span>
                </div>
              )}

              {/* Live Environmental Telemetry */}
              {airQuality && (
                <>
                  {/* 1. RULE-BASED POLLUTION ALERT BANNER */}
                  <PollutionAlertBanner
                    category={airQuality.category}
                    aqi={airQuality.aqi}
                  />

                  {/* 2. REAL-TIME AQI CARD */}
                  <AqiCard data={airQuality} />

                  {/* 3. WEATHER CONDITIONS CARD */}
                  <WeatherCard
                    temperature={weather?.temperature ?? airQuality.temperature}
                    apparentTemperature={weather?.apparent_temperature ?? airQuality.apparent_temperature}
                    humidity={weather?.humidity ?? airQuality.humidity}
                    windSpeed={weather?.wind_speed ?? airQuality.wind_speed}
                    windDirection={weather?.wind_direction ?? airQuality.wind_direction}
                    windCompass={weather?.wind_compass ?? airQuality.wind_compass}
                    weatherDescription={weather?.weather_description ?? airQuality.weather_description}
                    recordedAt={weather?.recorded_at || airQuality.recorded_at}
                    dataSource={weather?.data_source}
                  />

                  {/* 4. DAILY AIR QUALITY INSIGHT (RULE-BASED LOGIC) */}
                  <DailyInsightCard
                    aqi={airQuality.aqi}
                    category={airQuality.category}
                    pm25={airQuality.pm25}
                    insight={airQuality.insight}
                    windSpeed={weather?.wind_speed ?? airQuality.wind_speed}
                  />

                  {/* 5. RECOMMENDATIONS SECTION */}
                  <RecommendationsSection
                    recommendations={personalizedRecs.length > 0 ? personalizedRecs : DEMO_RECOMMENDATIONS}
                    generationSource={recsSource}
                    aiSummary={aiSummary}
                    onRefresh={() => fetchRecommendations(selectedLocation, true)}
                    isRefreshing={isRecsRefreshing || isRecsLoading}
                    limitations={recsLimitations}
                  />

                  {/* 6. CLEAN AIR GOALS & REAL TIMELINE CHART */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Clean Air Goals Checklist */}
                    <div className="lg:col-span-5">
                      <CleanAirGoalsCard initialGoals={DEMO_CLEAN_AIR_GOALS} />
                    </div>

                    {/* Timeline Area Visualization from Open-Meteo */}
                    <div className="lg:col-span-7">
                      <WeeklyAqiChart
                        data={timelinePoints}
                        dataSource={airQuality.data_source}
                      />
                    </div>
                  </div>

                  {/* 7. OPEN-METEO DATA ATTRIBUTION & CITATION FOOTER */}
                  <footer className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500 space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-slate-700">
                        <ShieldAlert className="w-4 h-4 text-emerald-600" />
                        <span>Environmental Data Attribution & Terms</span>
                      </div>
                      <a
                        href="https://open-meteo.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-semibold"
                      >
                        <span>Open-Meteo.com</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Air quality and weather telemetry provided by Open-Meteo under the Creative Commons Attribution 4.0 International license (CC BY 4.0). Atmospheric dispersion and particulate forecasts are generated from numerical weather models (Copernicus Atmosphere Monitoring Service / CAMS, NOAA GFS). All AQI computations adhere strictly to US EPA standards and are not equivalent to the Indian CPCB AQI.
                    </p>
                  </footer>
                </>
              )}
            </>
          ) : (
            <Suspense fallback={<ModuleLoadingSkeleton />}>
              {activeTab === 'assistant' ? (
                <AirQualityChat
                  location={selectedLocation}
                  airQuality={airQuality}
                  weather={weather}
                />
              ) : activeTab === 'action_planner' ? (
                <DailyActionPlanner
                  location={selectedLocation}
                  airQuality={airQuality}
                  weather={weather}
                />
              ) : activeTab === 'indoor_coach' ? (
                <IndoorAirOptimizer
                  location={selectedLocation}
                  airQuality={airQuality}
                  weather={weather}
                />
              ) : activeTab === 'impact_tracker' ? (
                <ImpactTracker
                  location={selectedLocation}
                />
              ) : activeTab === 'what_if' ? (
                <WhatIfSimulator
                  location={selectedLocation}
                  airQuality={airQuality}
                  weather={weather}
                />
              ) : activeTab === 'community' ? (
                <CommunityChallenges
                  location={selectedLocation}
                />
              ) : activeTab === 'settings' ? (
                <SettingsView onLocationUpdated={(loc) => setSelectedLocation(loc)} />
              ) : (
                <PlaceholderViews
                  tab={activeTab}
                  onGoToDashboard={() => setActiveTab('dashboard')}
                />
              )}
            </Suspense>
          )}
        </main>
      </div>

      {/* Location Search Modal */}
      <LocationSearchModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onSelectLocation={(loc) => {
          setSelectedLocation(loc);
        }}
        currentLocationName={selectedLocation.name}
      />
    </div>
  );
};
