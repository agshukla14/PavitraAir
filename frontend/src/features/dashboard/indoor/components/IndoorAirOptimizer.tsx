import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  IndoorGuidancePlan,
  IndoorActionItem,
  IndoorZone,
  LocationItem,
  AirQualityData,
  WeatherData,
} from '@/shared/types';
import { api } from '@/api';
import { useI18n } from '@/context/I18nContext';
import { getLocaleTag } from '@/i18n/helpers';
import { AlertCircle, Sliders, Wind, Info } from 'lucide-react';
import { IndoorHeader } from './IndoorHeader';
import { IndoorStrategyCards } from './IndoorStrategyCards';
import { IndoorActionCard } from './IndoorActionCard';
import { IndoorFilterBar } from './IndoorFilterBar';

interface IndoorAirOptimizerProps {
  location?: LocationItem;
  airQuality?: AirQualityData | null;
  weather?: WeatherData | null;
}

export const IndoorAirOptimizer: React.FC<IndoorAirOptimizerProps> = ({
  location,
  airQuality,
  weather,
}) => {
  const [plan, setPlan] = useState<IndoorGuidancePlan | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [togglingItems, setTogglingItems] = useState<Record<number, boolean>>({});
  const [activeZoneFilter, setActiveZoneFilter] = useState<'all' | IndoorZone>('all');
  const [expandedRationales, setExpandedRationales] = useState<Record<number, boolean>>({});
  const { language, t } = useI18n();

  const fetchGuidance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getIndoorGuidance({
        location: location?.name,
        latitude: location?.latitude,
        longitude: location?.longitude,
      });
      if (response && response.data) {
        setPlan(response.data);
      } else {
        setError('No indoor air quality guidance received.');
      }
    } catch (err: unknown) {
      console.error('Failed to load indoor air quality guidance:', err);
      const msg = err instanceof Error ? err.message : 'Could not load indoor guidance. Please retry.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [location?.name, location?.latitude, location?.longitude]);

  useEffect(() => {
    fetchGuidance();
  }, [fetchGuidance, language]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const response = await api.refreshIndoorGuidance({
        location: location?.name,
        latitude: location?.latitude,
        longitude: location?.longitude,
      });
      if (response && response.data) {
        setPlan(response.data);
      }
    } catch (err: unknown) {
      console.error('Failed to refresh indoor guidance:', err);
      const msg = err instanceof Error ? err.message : 'Failed to refresh indoor guidance. Please try again.';
      setError(msg);
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleItem = async (item: IndoorActionItem) => {
    if (!plan) return;
    const nextCompleted = !item.is_completed;
    const previousPlan = { ...plan };
    const updatedItems = plan.items.map((i) =>
      i.id === item.id ? { ...i, is_completed: nextCompleted } : i
    );
    const completedCount = updatedItems.filter((i) => i.is_completed).length;
    const totalCount = updatedItems.length;

    setPlan({
      ...plan,
      items: updatedItems,
      completed_items: completedCount,
      completion_percentage: totalCount > 0 ? (completedCount / totalCount) * 100 : 0,
    });

    setTogglingItems((prev) => ({ ...prev, [item.id]: true }));
    try {
      const response = await api.toggleIndoorItem(item.id, nextCompleted);
      if (response && response.data) {
        setPlan(response.data);
      }
    } catch (err) {
      console.error('Failed to update indoor action status:', err);
      setPlan(previousPlan);
    } finally {
      setTogglingItems((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const toggleRationale = (itemId: number) => {
    setExpandedRationales((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const getVentilationMeta = (status?: string, overallStatus?: string) => {
    const s = (status || '').toLowerCase();
    if (overallStatus === 'good' || s.includes('cross-ventilation') || s.includes('brief') || s.includes('natural') || s === 'open') {
      return { label: status || t('indoor.safeVent'), badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300', icon: Wind, indicatorColor: 'bg-emerald-500' };
    }
    if (overallStatus === 'moderate' || s.includes('midday') || s.includes('controlled') || s === 'caution') {
      return { label: status || t('indoor.cautionVent'), badgeClass: 'bg-amber-100 text-amber-800 border-amber-300', icon: Wind, indicatorColor: 'bg-amber-500' };
    }
    return { label: status || t('indoor.sealVent'), badgeClass: 'bg-rose-100 text-rose-800 border-rose-300', icon: Wind, indicatorColor: 'bg-rose-500' };
  };

  const filteredItems = useMemo(() => {
    if (!plan?.items) return [];
    if (activeZoneFilter === 'all') return plan.items;
    return plan.items.filter((i) => i.zone === activeZoneFilter);
  }, [plan?.items, activeZoneFilter]);

  const zoneCounts = useMemo(() => {
    const counts: Record<string, number> = { all: plan?.items?.length || 0 };
    if (plan?.items) {
      for (const it of plan.items) {
        counts[it.zone] = (counts[it.zone] || 0) + 1;
      }
    }
    return counts;
  }, [plan?.items]);

  const formattedDate = new Date().toLocaleDateString(getLocaleTag(language), {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (loading && !plan) {
    return (
      <div className="space-y-6 animate-pulse" data-testid="indoor-loading-skeleton">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-6 w-52 bg-slate-200 rounded" />
            <div className="h-4 w-80 bg-slate-100 rounded" />
          </div>
          <div className="h-10 w-36 bg-slate-200 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="h-4 w-24 bg-slate-200 rounded" />
              <div className="h-6 w-36 bg-slate-300 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <IndoorHeader
        plan={plan}
        location={location}
        airQuality={airQuality}
        weather={weather}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        formattedDate={formattedDate}
      />

      {error && (
        <div role="alert" aria-live="assertive" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchGuidance}
            className="text-xs font-bold underline hover:no-underline text-rose-900 cursor-pointer"
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      {plan && (
        <IndoorStrategyCards
          plan={plan}
          ventMeta={getVentilationMeta(plan.ventilation_status, plan.overall_status ?? undefined)}
        />
      )}

      {/* Modeled Guidance Safety Disclosure Banner */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 text-xs text-slate-600 flex items-start gap-3 shadow-sm">
        <Info className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-slate-900 font-semibold">{t('indoor.disclosureLabel')} </strong>
          {plan?.safety_disclosure || t('indoor.disclosureFallback')}
        </div>
      </div>

      {/* Checklist Progress Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              {t('indoor.progressTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('indoor.interventionsExecuted', { done: plan?.completed_items ?? 0, total: plan?.total_items ?? 0 })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-slate-900">
              {Math.round(plan?.completion_percentage ?? 0)}%
            </span>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {Math.round(plan?.completion_percentage ?? 0) === 100
                ? t('indoor.allDone')
                : Math.round(plan?.completion_percentage ?? 0) >= 50
                ? t('indoor.inProgress')
                : t('indoor.pending')}
            </span>
          </div>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${plan?.completion_percentage ?? 0}%` }}
          />
        </div>
      </div>

      <IndoorFilterBar
        plan={plan}
        activeZoneFilter={activeZoneFilter}
        setActiveZoneFilter={setActiveZoneFilter}
        zoneCounts={zoneCounts}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.map((item) => (
          <IndoorActionCard
            key={item.id}
            item={item}
            isToggling={Boolean(togglingItems[item.id])}
            isRationaleExpanded={Boolean(expandedRationales[item.id])}
            onToggleItem={handleToggleItem}
            onToggleRationale={toggleRationale}
          />
        ))}
      </div>

      {filteredItems.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
            <Sliders className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">{t('indoor.noProtocols')}</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {t('indoor.noProtocolsSub')}
          </p>
        </div>
      )}
    </div>
  );
};
