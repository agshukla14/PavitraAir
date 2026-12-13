import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { Sidebar, SidebarTab } from '@/shared/components/Sidebar';
import { LocationSearchModal } from '@/features/dashboard/components/LocationSearchModal';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/context/I18nContext';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import { DashboardOverviewTab } from '@/features/dashboard/components/DashboardOverviewTab';
import { DEFAULT_LOCATION, ModuleLoadingSkeleton, buildTimelinePoints } from '@/features/dashboard/components/dashboardUtils';
import {
  AirQualityData,
  WeatherData,
  WeeklyAqiPoint,
  LocationItem,
  BackendHealth,
  RecommendationItem,
} from '@/shared/types';
import { api } from '@/api';

const AirQualityChat = lazy(() =>
  import('@/features/dashboard/chat/components/AirQualityChat').then((m) => ({ default: m.AirQualityChat }))
);
const DailyActionPlanner = lazy(() =>
  import('@/features/dashboard/planner/components/DailyActionPlanner').then((m) => ({ default: m.DailyActionPlanner }))
);
const IndoorAirOptimizer = lazy(() =>
  import('@/features/dashboard/indoor/components/IndoorAirOptimizer').then((m) => ({ default: m.IndoorAirOptimizer }))
);
const ImpactTracker = lazy(() =>
  import('@/features/dashboard/impact/components/ImpactTracker').then((m) => ({ default: m.ImpactTracker }))
);
const WhatIfSimulator = lazy(() =>
  import('@/features/dashboard/simulator/components/WhatIfSimulator').then((m) => ({ default: m.WhatIfSimulator }))
);
const CommunityChallenges = lazy(() =>
  import('@/features/dashboard/community/components/CommunityChallenges').then((m) => ({ default: m.CommunityChallenges }))
);
const SettingsView = lazy(() =>
  import('@/features/dashboard/settings/components/SettingsView').then((m) => ({ default: m.SettingsView }))
);

interface DashboardPageProps {
  onNavigateLanding: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigateLanding }) => {
  const { user, logout } = useAuth();
  const { language } = useI18n();
  const [activeTab, setActiveTab] = useState<SidebarTab>('dashboard');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [timelinePoints, setTimelinePoints] = useState<WeeklyAqiPoint[]>([]);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  const [personalizedRecs, setPersonalizedRecs] = useState<RecommendationItem[]>([]);
  const [recsSource, setRecsSource] = useState<string>('rule_based_fallback');
  const [aiSummary, setAiSummary] = useState<string | undefined>(undefined);
  const [isRecsLoading, setIsRecsLoading] = useState<boolean>(false);
  const [isRecsRefreshing, setIsRecsRefreshing] = useState<boolean>(false);
  const [recsLimitations, setRecsLimitations] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [backendHealth, setBackendHealth] = useState<BackendHealth | null>(null);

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

  const fetchEnvironmentalData = useCallback(async (loc: LocationItem, refreshOnly = false, forceDemo?: boolean) => {
    if (refreshOnly) setIsRefreshing(true);
    else setIsLoading(true);
    setErrorMessage(null);
    const useDemo = forceDemo !== undefined ? forceDemo : isDemoMode;

    try {
      const aqResponse = await api.getCurrentAirQuality({
        latitude: loc.latitude,
        longitude: loc.longitude,
        location: loc.name,
        demo: useDemo,
      });

      if (!aqResponse.success || !aqResponse.data) {
        throw new Error(aqResponse.message || 'Unable to retrieve air quality data.');
      }
      setAirQuality(aqResponse.data);

      try {
        const weatherResponse = await api.getCurrentWeather(loc.latitude, loc.longitude);
        if (weatherResponse.data) setWeather(weatherResponse.data);
      } catch (wErr) {
        console.warn('Weather fetch warning:', wErr);
      }

      try {
        const [histRes, fcRes] = await Promise.all([
          api.getAirQualityHistory(loc.latitude, loc.longitude, 2),
          api.getAirQualityForecast(loc.latitude, loc.longitude, 2),
        ]);
        const points = buildTimelinePoints(histRes.data?.hourly, fcRes.data?.hourly);
        if (points.length > 0) setTimelinePoints(points);
      } catch (trendErr) {
        console.warn('Hourly trends fetch warning:', trendErr);
      }
    } catch (err: unknown) {
      console.error('Error fetching environmental telemetry:', err);
      setErrorMessage(err instanceof Error ? err.message : 'Could not connect to environmental data servers.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [isDemoMode]);

  const fetchRecommendations = useCallback(async (loc: LocationItem, isRefresh = false) => {
    if (isRefresh) setIsRecsRefreshing(true);
    else setIsRecsLoading(true);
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
      console.warn('Personalized recommendations fetch failed:', err);
    } finally {
      setIsRecsLoading(false);
      setIsRecsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchEnvironmentalData(selectedLocation);
    fetchRecommendations(selectedLocation);
  }, [selectedLocation, language, fetchEnvironmentalData, fetchRecommendations]);

  const handleLogout = async () => {
    await logout();
    onNavigateLanding();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNavigateLanding={onNavigateLanding}
        backendConnected={backendHealth?.status === 'healthy'}
        user={user}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-72">
        <DashboardHeader
          user={user}
          selectedLocation={selectedLocation}
          isDemoMode={isDemoMode}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          airQuality={airQuality}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenLocationModal={() => setIsLocationModalOpen(true)}
          onToggleDemoMode={() => {
            const next = !isDemoMode;
            setIsDemoMode(next);
            fetchEnvironmentalData(selectedLocation, true, next);
          }}
          onRefreshTelemetry={() => fetchEnvironmentalData(selectedLocation, true)}
          onNavigateSettings={() => setActiveTab('settings')}
          onLogout={handleLogout}
        />

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'dashboard' ? (
            <DashboardOverviewTab
              user={user}
              selectedLocation={selectedLocation}
              airQuality={airQuality}
              weather={weather}
              timelinePoints={timelinePoints}
              personalizedRecs={personalizedRecs}
              recsSource={recsSource}
              aiSummary={aiSummary}
              recsLimitations={recsLimitations}
              isLoading={isLoading}
              isRecsLoading={isRecsLoading}
              isRecsRefreshing={isRecsRefreshing}
              errorMessage={errorMessage}
              onRetryConnection={() => fetchEnvironmentalData(selectedLocation)}
              onOpenLocationModal={() => setIsLocationModalOpen(true)}
              onRefreshRecs={() => fetchRecommendations(selectedLocation, true)}
            />
          ) : (
            <Suspense fallback={<ModuleLoadingSkeleton />}>
              {activeTab === 'assistant' ? (
                <AirQualityChat location={selectedLocation} airQuality={airQuality} weather={weather} />
              ) : activeTab === 'action_planner' ? (
                <DailyActionPlanner location={selectedLocation} airQuality={airQuality} weather={weather} />
              ) : activeTab === 'indoor_coach' ? (
                <IndoorAirOptimizer location={selectedLocation} airQuality={airQuality} weather={weather} />
              ) : activeTab === 'impact_tracker' ? (
                <ImpactTracker location={selectedLocation} />
              ) : activeTab === 'what_if' ? (
                <WhatIfSimulator location={selectedLocation} airQuality={airQuality} weather={weather} />
              ) : activeTab === 'community' ? (
                <CommunityChallenges location={selectedLocation} />
              ) : activeTab === 'settings' ? (
                <SettingsView onLocationUpdated={(loc) => setSelectedLocation(loc)} />
              ) : null}
            </Suspense>
          )}
        </main>
      </div>

      <LocationSearchModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onSelectLocation={(loc) => setSelectedLocation(loc)}
        currentLocationName={selectedLocation.name}
      />
    </div>
  );
};
