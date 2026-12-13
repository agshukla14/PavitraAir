import React, { useState, useEffect, useCallback } from 'react';
import {
  DailyActionPlan,
  DailyActionItem,
  LocationItem,
  AirQualityData,
  WeatherData,
} from '@/shared/types';
import { api } from '@/api';
import { useI18n } from '@/context/I18nContext';
import { getLocaleTag } from '@/i18n/helpers';
import { AlertCircle } from 'lucide-react';
import { PlannerHeader } from './PlannerHeader';
import { ActionSlotSection } from './ActionSlotSection';
import { PlannerProgress } from './PlannerProgress';
import { getCategoryMeta, getPriorityBadge, getSlotMeta } from './plannerUtils';

interface DailyActionPlannerProps {
  location?: LocationItem;
  airQuality?: AirQualityData | null;
  weather?: WeatherData | null;
}

export const DailyActionPlanner: React.FC<DailyActionPlannerProps> = ({
  location,
  airQuality,
  weather,
}) => {
  const [plan, setPlan] = useState<DailyActionPlan | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [regenerating, setRegenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [togglingItems, setTogglingItems] = useState<Record<number, boolean>>({});
  const [activeSlotFilter, setActiveSlotFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');
  const [expandedTimingReasons, setExpandedTimingReasons] = useState<Record<number, boolean>>({});

  const { language, t } = useI18n();

  const fetchPlan = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getTodayActionPlan({
        location: location?.name,
        latitude: location?.latitude,
        longitude: location?.longitude,
      });
      if (response && response.data) {
        setPlan(response.data);
      } else {
        setError('No daily action plan data received.');
      }
    } catch (err: unknown) {
      console.error('Failed to load daily action plan:', err);
      const msg = err instanceof Error ? err.message : 'Could not load your daily action plan. Please retry.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [location?.name, location?.latitude, location?.longitude]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan, language]);

  const handleRegenerate = async () => {
    setRegenerating(true);
    setError(null);
    try {
      const response = await api.regenerateActionPlan({
        location: location?.name,
        latitude: location?.latitude,
        longitude: location?.longitude,
      });
      if (response && response.data) {
        setPlan(response.data);
      }
    } catch (err: unknown) {
      console.error('Failed to regenerate daily action plan:', err);
      const msg = err instanceof Error ? err.message : 'Failed to regenerate action plan. Please try again.';
      setError(msg);
    } finally {
      setRegenerating(false);
    }
  };

  const handleToggleItem = async (item: DailyActionItem) => {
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
      const response = await api.toggleActionItem(item.id, nextCompleted);
      if (response && response.data) {
        setPlan(response.data);
      }
    } catch (err) {
      console.error('Failed to update action item status:', err);
      setPlan(previousPlan);
    } finally {
      setTogglingItems((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  const toggleTimingReason = (itemId: number) => {
    setExpandedTimingReasons((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const morningItems = plan?.items.filter((i) => i.time_slot === 'morning') || [];
  const afternoonItems = plan?.items.filter((i) => i.time_slot === 'afternoon') || [];
  const eveningItems = plan?.items.filter((i) => i.time_slot === 'evening') || [];

  const formattedDate = new Date().toLocaleDateString(getLocaleTag(language), {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (loading && !plan) {
    return (
      <div className="space-y-6 animate-pulse" data-testid="planner-loading-skeleton">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-6 w-48 bg-slate-200 rounded" />
            <div className="h-4 w-72 bg-slate-100 rounded" />
          </div>
          <div className="h-10 w-36 bg-slate-200 rounded-xl" />
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="h-5 w-40 bg-slate-200 rounded" />
          <div className="h-3 w-full bg-slate-100 rounded-full" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="h-6 w-32 bg-slate-200 rounded" />
              <div className="h-24 bg-slate-50 rounded-xl" />
              <div className="h-24 bg-slate-50 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PlannerHeader
        plan={plan}
        location={location}
        airQuality={airQuality}
        weather={weather}
        regenerating={regenerating}
        onRegenerate={handleRegenerate}
        formattedDate={formattedDate}
      />

      {error && (
        <div role="alert" aria-live="assertive" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchPlan}
            className="text-xs font-bold underline hover:no-underline text-rose-900 cursor-pointer"
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      <PlannerProgress
        plan={plan}
        activeSlotFilter={activeSlotFilter}
        setActiveSlotFilter={setActiveSlotFilter}
        morningCount={morningItems.length}
        afternoonCount={afternoonItems.length}
        eveningCount={eveningItems.length}
      />

      <div className="space-y-6">
        {(activeSlotFilter === 'all' || activeSlotFilter === 'morning') && (
          <ActionSlotSection
            slot="morning"
            slotMeta={getSlotMeta('morning', t)}
            items={morningItems}
            onToggleItem={handleToggleItem}
            togglingItems={togglingItems}
            getCategoryMeta={(cat) => getCategoryMeta(cat, t)}
            getPriorityBadge={(p) => getPriorityBadge(p, t)}
            expandedTimingReasons={expandedTimingReasons}
            toggleTimingReason={toggleTimingReason}
          />
        )}

        {(activeSlotFilter === 'all' || activeSlotFilter === 'afternoon') && (
          <ActionSlotSection
            slot="afternoon"
            slotMeta={getSlotMeta('afternoon', t)}
            items={afternoonItems}
            onToggleItem={handleToggleItem}
            togglingItems={togglingItems}
            getCategoryMeta={(cat) => getCategoryMeta(cat, t)}
            getPriorityBadge={(p) => getPriorityBadge(p, t)}
            expandedTimingReasons={expandedTimingReasons}
            toggleTimingReason={toggleTimingReason}
          />
        )}

        {(activeSlotFilter === 'all' || activeSlotFilter === 'evening') && (
          <ActionSlotSection
            slot="evening"
            slotMeta={getSlotMeta('evening', t)}
            items={eveningItems}
            onToggleItem={handleToggleItem}
            togglingItems={togglingItems}
            getCategoryMeta={(cat) => getCategoryMeta(cat, t)}
            getPriorityBadge={(p) => getPriorityBadge(p, t)}
            expandedTimingReasons={expandedTimingReasons}
            toggleTimingReason={toggleTimingReason}
          />
        )}
      </div>
    </div>
  );
};
