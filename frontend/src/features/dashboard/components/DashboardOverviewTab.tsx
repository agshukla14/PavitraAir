import React, { Suspense, lazy } from 'react';
import { useI18n } from '@/context/I18nContext';
import {
  Briefcase,
  Car,
  Users,
  CheckCircle2,
  AlertTriangle,
  Search,
  Loader2,
  ShieldAlert,
  ExternalLink,
} from 'lucide-react';
import { AqiCard } from '@/features/dashboard/aqi/components/AqiCard';
import { WeatherCard } from '@/features/dashboard/components/WeatherCard';
import { DailyInsightCard } from '@/features/dashboard/components/DailyInsightCard';
import { RecommendationsSection } from '@/features/dashboard/chat/components/RecommendationsSection';
import { CleanAirGoalsCard } from '@/features/dashboard/components/CleanAirGoalsCard';
import { PollutionAlertBanner } from '@/features/dashboard/components/PollutionAlertBanner';
import { DEMO_RECOMMENDATIONS, DEMO_CLEAN_AIR_GOALS } from '@/features/demo/mockData';
import {
  AirQualityData,
  WeatherData,
  WeeklyAqiPoint,
  LocationItem,
  RecommendationItem,
  User,
} from '@/shared/types';

const WeeklyAqiChart = lazy(() =>
  import('@/features/dashboard/aqi/components/WeeklyAqiChart').then((m) => ({ default: m.WeeklyAqiChart }))
);

interface DashboardOverviewTabProps {
  user: User | null;
  selectedLocation: LocationItem;
  airQuality: AirQualityData | null;
  weather: WeatherData | null;
  timelinePoints: WeeklyAqiPoint[];
  personalizedRecs: RecommendationItem[];
  recsSource: string;
  aiSummary?: string;
  recsLimitations: string[];
  isLoading: boolean;
  isRecsLoading: boolean;
  isRecsRefreshing: boolean;
  errorMessage: string | null;
  onRetryConnection: () => void;
  onOpenLocationModal: () => void;
  onRefreshRecs: () => void;
}

export const DashboardOverviewTab: React.FC<DashboardOverviewTabProps> = ({
  user,
  selectedLocation,
  airQuality,
  weather,
  timelinePoints,
  personalizedRecs,
  recsSource,
  aiSummary,
  recsLimitations,
  isLoading,
  isRecsLoading,
  isRecsRefreshing,
  errorMessage,
  onRetryConnection,
  onOpenLocationModal,
  onRefreshRecs,
}) => {
  const { t } = useI18n();

  return (
    <>
      {/* Personalized Profile Summary Strip */}
      {user && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-[10px] text-slate-400 block font-medium">{t('dashboard.occupation')}</span>
              <span className="font-semibold text-slate-800 truncate block">
                {user.lifestyle?.occupation || t('dashboard.notConfigured')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
              <Car className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-[10px] text-slate-400 block font-medium">{t('dashboard.commuteMode')}</span>
              <span className="font-semibold text-slate-800 truncate block">
                {user.lifestyle?.transportation_method || t('dashboard.notConfigured')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-[10px] text-slate-400 block font-medium">{t('dashboard.household')}</span>
              <span className="font-semibold text-slate-800 truncate block">
                {user.profile?.household_size || 1}{' '}
                {user.profile?.household_size === 1 ? t('dashboard.member') : t('dashboard.members')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-[10px] text-slate-400 block font-medium">{t('dashboard.lifestyleProfile')}</span>
              <span className="font-semibold text-teal-800 truncate block">
                {user.profile?.onboarding_completed ? t('dashboard.fullyConfigured') : t('dashboard.setupIncomplete')}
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
              <span className="font-bold block text-sm">{t('dashboard.failedLive')}</span>
              <p className="text-rose-700 mt-0.5">{errorMessage}</p>
            </div>
          </div>
          <button
            onClick={onRetryConnection}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            {t('dashboard.retryConnection')}
          </button>
        </div>
      )}

      {/* Station Identity & Transparency Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-bold text-slate-900">
            {t('dashboard.station')}: {selectedLocation.display_name || selectedLocation.name}
          </span>
          <span className="text-slate-400 hidden sm:inline">•</span>
          <span className="text-slate-500 hidden sm:inline">
            ({selectedLocation.latitude.toFixed(3)}°N, {selectedLocation.longitude.toFixed(3)}°E)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenLocationModal}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1 rounded-lg border border-emerald-200 transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{t('dashboard.changeStation')}</span>
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && !airQuality && (
        <div className="py-16 flex flex-col items-center justify-center text-slate-500 text-sm gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          <span className="font-medium">
            {t('dashboard.loadingTelemetry')}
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
            caqmGrap={airQuality.caqm_grap}
            diurnalWindows={airQuality.diurnal_windows}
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

          {/* 4. DAILY AIR QUALITY INSIGHT */}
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
            onRefresh={onRefreshRecs}
            isRefreshing={isRecsRefreshing || isRecsLoading}
            limitations={recsLimitations}
          />

          {/* 6. CLEAN AIR GOALS & REAL TIMELINE CHART */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5">
              <CleanAirGoalsCard initialGoals={DEMO_CLEAN_AIR_GOALS} />
            </div>

            <div className="lg:col-span-7">
              <Suspense
                fallback={
                  <div className="h-72 rounded-2xl bg-white border border-slate-200/80 p-6 flex items-center justify-center text-xs text-slate-400">
                    {t('dashboard.loadingTimeline')}
                  </div>
                }
              >
                <WeeklyAqiChart
                  data={timelinePoints}
                  dataSource={airQuality.data_source}
                />
              </Suspense>
            </div>
          </div>

          {/* 7. OPEN-METEO DATA ATTRIBUTION & CITATION FOOTER */}
          <footer className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <ShieldAlert className="w-4 h-4 text-emerald-600" />
                <span>{t('dashboard.attributionTitle')}</span>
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
              {t('dashboard.attributionBody')}
            </p>
          </footer>
        </>
      )}
    </>
  );
};
