import React, { useState, useEffect, useCallback } from 'react';
import {
  DailyActionPlan,
  DailyActionItem,
  LocationItem,
  AirQualityData,
  WeatherData,
} from '../../types';
import { api } from '../../services/api';
import {
  CalendarCheck,
  Sparkles,
  ShieldCheck,
  RotateCw,
  Sunrise,
  Sun,
  Moon,
  Clock,
  CheckCircle2,
  Circle,
  AlertCircle,
  Bike,
  Home,
  Activity,
  Wind,
  Heart,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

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
    } catch (err: any) {
      console.error('Failed to load daily action plan:', err);
      setError(err?.message || 'Could not load your daily action plan. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [location?.name, location?.latitude, location?.longitude]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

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
    } catch (err: any) {
      console.error('Failed to regenerate daily action plan:', err);
      setError(err?.message || 'Failed to regenerate action plan. Please try again.');
    } finally {
      setRegenerating(false);
    }
  };

  const handleToggleItem = async (item: DailyActionItem) => {
    if (!plan) return;
    const nextCompleted = !item.is_completed;

    // Optimistic UI update
    const previousPlan = { ...plan };
    const updatedItems = plan.items.map((i) =>
      i.id === item.id ? { ...i, is_completed: nextCompleted } : i
    );
    const completedCount = updatedItems.filter((i) => i.is_completed).length;
    const totalCount = updatedItems.length;
    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    setPlan({
      ...plan,
      items: updatedItems,
      completed_items: completedCount,
      completion_percentage: percentage,
    });

    setTogglingItems((prev) => ({ ...prev, [item.id]: true }));

    try {
      const response = await api.toggleActionItem(item.id, nextCompleted);
      if (response && response.data) {
        setPlan(response.data);
      }
    } catch (err: any) {
      console.error(`Failed to toggle action item ${item.id}:`, err);
      // Revert optimistic update
      setPlan(previousPlan);
    } finally {
      setTogglingItems((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  };

  const toggleTimingReason = (itemId: number) => {
    setExpandedTimingReasons((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  // Helper resolvers
  const getCategoryMeta = (category: string) => {
    const cat = category.toLowerCase().replace(/\s+/g, '_');
    switch (cat) {
      case 'commute':
      case 'transportation':
        return {
          label: 'Commute & Transit',
          icon: Bike,
          badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
        };
      case 'indoor_air':
      case 'home':
        return {
          label: 'Indoor Air Quality',
          icon: Home,
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        };
      case 'outdoor_window':
      case 'ventilation':
        return {
          label: 'Safe Ventilation',
          icon: Wind,
          badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
        };
      case 'exercise':
      case 'outdoor_safety':
        return {
          label: 'Physical Activity',
          icon: Activity,
          badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
        };
      case 'household':
      case 'vulnerable_care':
        return {
          label: 'Household & Family',
          icon: Heart,
          badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        };
      default:
        return {
          label: 'Clean Living',
          icon: Sparkles,
          badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
        };
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            High Priority
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Low Priority
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Medium Priority
          </span>
        );
    }
  };

  const getSlotMeta = (slot: 'morning' | 'afternoon' | 'evening') => {
    switch (slot) {
      case 'morning':
        return {
          title: 'Morning Routine',
          timeRange: '6:00 AM – 11:30 AM',
          focus: 'Morning commute N95 masking, smog thermal inversion defense & pre-work preparation',
          icon: Sunrise,
          headerColor: 'text-amber-600',
          bgColor: 'bg-amber-500/10',
          borderColor: 'border-amber-200',
        };
      case 'afternoon':
        return {
          title: 'Afternoon Strategy',
          timeRange: '12:00 PM – 4:00 PM',
          focus: 'Solar boundary-layer ventilation window, workplace air exchange & hydration',
          icon: Sun,
          headerColor: 'text-orange-600',
          bgColor: 'bg-orange-500/10',
          borderColor: 'border-orange-200',
        };
      case 'evening':
        return {
          title: 'Evening & Night Preparation',
          timeRange: '5:00 PM – 10:00 PM',
          focus: 'Nocturnal settling prevention, indoor workout alternative & bedroom purifier recovery',
          icon: Moon,
          headerColor: 'text-indigo-600',
          bgColor: 'bg-indigo-500/10',
          borderColor: 'border-indigo-200',
        };
    }
  };

  // Filter items by slot
  const morningItems = plan?.items.filter((i) => i.time_slot === 'morning') || [];
  const afternoonItems = plan?.items.filter((i) => i.time_slot === 'afternoon') || [];
  const eveningItems = plan?.items.filter((i) => i.time_slot === 'evening') || [];

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (loading && !plan) {
    return (
      <div className="space-y-6 animate-pulse" data-testid="planner-loading-skeleton">
        {/* Header Skeleton */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-6 w-48 bg-slate-200 rounded" />
            <div className="h-4 w-72 bg-slate-100 rounded" />
          </div>
          <div className="h-10 w-36 bg-slate-200 rounded-xl" />
        </div>

        {/* Progress Skeleton */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="h-5 w-40 bg-slate-200 rounded" />
          <div className="h-3 w-full bg-slate-100 rounded-full" />
        </div>

        {/* Slots Skeleton */}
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
      {/* Top Banner / Header Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
              <CalendarCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                  Daily Action Planner
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  {formattedDate}
                </span>
                {plan?.generation_source === 'gemini' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-800 border border-purple-200">
                    <Sparkles className="w-3 h-3 text-purple-600" />
                    Gemini AI Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    Deterministic Rule-Based
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Personalized time-structured checklist tailored to today’s atmospheric conditions and your daily habits.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 self-start md:self-auto">
            <button
              onClick={handleRegenerate}
              disabled={regenerating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
              title="Refresh checklist with live telemetry"
            >
              <RotateCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
              <span>{regenerating ? 'Regenerating...' : 'Regenerate Plan'}</span>
            </button>
          </div>
        </div>

        {/* Environmental Context Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-slate-700">Location:</span>
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-medium">
              {plan?.location_name || location?.name || 'Local Area'}
            </span>
            <span>•</span>
            <span className="font-semibold text-slate-700">Live US AQI:</span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold border border-amber-200">
              {plan?.environmental_context?.aqi ?? airQuality?.aqi ?? 'N/A'} (
              {plan?.environmental_context?.aqi_category ?? airQuality?.category ?? 'Moderate'})
            </span>
            <span>•</span>
            <span className="font-semibold text-slate-700">Weather:</span>
            <span className="text-slate-700">
              {plan?.environmental_context?.temperature ?? weather?.temperature ?? 28}°C,{' '}
              {plan?.environmental_context?.weather_description ?? weather?.weather_description ?? 'Fair'}
            </span>
          </div>

          <div className="text-slate-400 text-[11px]">
            Updated: {plan?.plan_date || 'Today'}
          </div>
        </div>

        {/* AI / Fallback Summary Callout */}
        {plan?.summary && (
          <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs md:text-sm text-slate-700 leading-relaxed flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-900">Today’s Environmental Focus: </span>
              {plan.summary}
            </div>
          </div>
        )}
      </div>

      {/* Progress & Completion Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Today's Action Progress
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {plan?.completed_items ?? 0} of {plan?.total_items ?? 0} actions completed
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-slate-900">
              {Math.round(plan?.completion_percentage ?? 0)}%
            </span>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {Math.round(plan?.completion_percentage ?? 0) === 100
                ? 'All Done!'
                : Math.round(plan?.completion_percentage ?? 0) >= 50
                ? 'Halfway'
                : 'In Progress'}
            </span>
          </div>
        </div>

        {/* Visual Progress Bar */}
        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${plan?.completion_percentage ?? 0}%` }}
          />
        </div>

        {/* Motivational prompt */}
        <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          {Math.round(plan?.completion_percentage ?? 0) === 100
            ? 'Outstanding! You have completed all scheduled exposure-reduction actions for today.'
            : Math.round(plan?.completion_percentage ?? 0) >= 50
            ? 'Great work! You are actively defending your family’s clean air routine today.'
            : 'Check off actions as you execute them across morning, afternoon, and evening.'}
        </p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchPlan}
            className="text-xs font-bold underline hover:no-underline text-rose-900 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Time Slot Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveSlotFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            activeSlotFilter === 'all'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          All Actions ({plan?.total_items || 6})
        </button>
        <button
          onClick={() => setActiveSlotFilter('morning')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSlotFilter === 'morning'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Sunrise className="w-3.5 h-3.5" />
          Morning ({morningItems.length})
        </button>
        <button
          onClick={() => setActiveSlotFilter('afternoon')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSlotFilter === 'afternoon'
              ? 'bg-orange-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Sun className="w-3.5 h-3.5" />
          Afternoon ({afternoonItems.length})
        </button>
        <button
          onClick={() => setActiveSlotFilter('evening')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSlotFilter === 'evening'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Moon className="w-3.5 h-3.5" />
          Evening ({eveningItems.length})
        </button>
      </div>

      {/* Structured Sections */}
      <div className="space-y-6">
        {/* Morning Section */}
        {(activeSlotFilter === 'all' || activeSlotFilter === 'morning') && (
          <ActionSlotSection
            slot="morning"
            slotMeta={getSlotMeta('morning')}
            items={morningItems}
            onToggleItem={handleToggleItem}
            togglingItems={togglingItems}
            getCategoryMeta={getCategoryMeta}
            getPriorityBadge={getPriorityBadge}
            expandedTimingReasons={expandedTimingReasons}
            toggleTimingReason={toggleTimingReason}
          />
        )}

        {/* Afternoon Section */}
        {(activeSlotFilter === 'all' || activeSlotFilter === 'afternoon') && (
          <ActionSlotSection
            slot="afternoon"
            slotMeta={getSlotMeta('afternoon')}
            items={afternoonItems}
            onToggleItem={handleToggleItem}
            togglingItems={togglingItems}
            getCategoryMeta={getCategoryMeta}
            getPriorityBadge={getPriorityBadge}
            expandedTimingReasons={expandedTimingReasons}
            toggleTimingReason={toggleTimingReason}
          />
        )}

        {/* Evening Section */}
        {(activeSlotFilter === 'all' || activeSlotFilter === 'evening') && (
          <ActionSlotSection
            slot="evening"
            slotMeta={getSlotMeta('evening')}
            items={eveningItems}
            onToggleItem={handleToggleItem}
            togglingItems={togglingItems}
            getCategoryMeta={getCategoryMeta}
            getPriorityBadge={getPriorityBadge}
            expandedTimingReasons={expandedTimingReasons}
            toggleTimingReason={toggleTimingReason}
          />
        )}
      </div>
    </div>
  );
};

// Subcomponent for each Time Slot Section
interface ActionSlotSectionProps {
  slot: 'morning' | 'afternoon' | 'evening';
  slotMeta: {
    title: string;
    timeRange: string;
    focus: string;
    icon: React.ElementType;
    headerColor: string;
    bgColor: string;
    borderColor: string;
  };
  items: DailyActionItem[];
  onToggleItem: (item: DailyActionItem) => void;
  togglingItems: Record<number, boolean>;
  getCategoryMeta: (category: string) => {
    label: string;
    icon: React.ElementType;
    badgeClass: string;
  };
  getPriorityBadge: (priority: string) => React.ReactNode;
  expandedTimingReasons: Record<number, boolean>;
  toggleTimingReason: (id: number) => void;
}

const ActionSlotSection: React.FC<ActionSlotSectionProps> = ({
  slotMeta,
  items,
  onToggleItem,
  togglingItems,
  getCategoryMeta,
  getPriorityBadge,
  expandedTimingReasons,
  toggleTimingReason,
}) => {
  const Icon = slotMeta.icon;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      {/* Section Header */}
      <div className={`p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2`}>
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${slotMeta.bgColor} ${slotMeta.headerColor}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-900 text-base">{slotMeta.title}</h3>
              <span className="text-xs text-slate-500 font-medium px-2 py-0.5 bg-slate-100 rounded-full">
                {slotMeta.timeRange}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{slotMeta.focus}</p>
          </div>
        </div>

        <div className="text-xs font-semibold text-slate-500">
          {items.filter((i) => i.is_completed).length} of {items.length} completed
        </div>
      </div>

      {/* Items List */}
      <div className="divide-y divide-slate-100">
        {items.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            No actions scheduled for this time slot.
          </div>
        ) : (
          items.map((item) => {
            const catMeta = getCategoryMeta(item.category);
            const CatIcon = catMeta.icon;
            const isToggling = togglingItems[item.id];
            const isTimingExpanded = expandedTimingReasons[item.id];

            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 transition-colors ${
                  item.is_completed ? 'bg-emerald-50/20' : 'hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {/* Checkbox Button */}
                  <button
                    onClick={() => onToggleItem(item)}
                    disabled={isToggling}
                    className="mt-0.5 rounded-lg text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer disabled:opacity-50 transition-transform active:scale-95"
                    aria-label={`Mark ${item.title} as ${item.is_completed ? 'pending' : 'completed'}`}
                  >
                    {item.is_completed ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 fill-emerald-100" />
                    ) : (
                      <Circle className="w-6 h-6 text-slate-300 hover:text-emerald-500" />
                    )}
                  </button>

                  {/* Item Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      {/* Priority Badge */}
                      {getPriorityBadge(item.priority)}

                      {/* Category Badge */}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${catMeta.badgeClass}`}
                      >
                        <CatIcon className="w-3 h-3" />
                        {catMeta.label}
                      </span>
                    </div>

                    {/* Title */}
                    <h4
                      className={`text-sm font-bold text-slate-900 transition-all ${
                        item.is_completed ? 'line-through text-slate-400' : ''
                      }`}
                    >
                      {item.title}
                    </h4>

                    {/* Description */}
                    <p
                      className={`text-xs text-slate-600 mt-1 leading-relaxed ${
                        item.is_completed ? 'text-slate-400' : ''
                      }`}
                    >
                      {item.description}
                    </p>

                    {/* Action Step */}
                    {item.action && (
                      <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs text-slate-700 font-medium flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-slate-900">Step: </strong>
                          {item.action}
                        </span>
                      </div>
                    )}

                    {/* Timing Rationale Toggle */}
                    {item.timing_reason && (
                      <div className="mt-2">
                        <button
                          onClick={() => toggleTimingReason(item.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors cursor-pointer"
                        >
                          <Clock className="w-3 h-3 text-emerald-600" />
                          <span>Why this timing?</span>
                          {isTimingExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>

                        {isTimingExpanded && (
                          <div className="mt-1.5 p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-100 text-xs text-slate-600 leading-relaxed">
                            <span className="font-semibold text-emerald-900">Atmospheric timing insight: </span>
                            {item.timing_reason}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
