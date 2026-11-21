import React, { useState, useEffect, useCallback } from 'react';
import {
  IndoorGuidancePlan,
  IndoorActionItem,
  IndoorZone,
  LocationItem,
  AirQualityData,
  WeatherData,
} from '../../types';
import { api } from '../../services/api';
import {
  Home,
  Wind,
  Sparkles,
  ShieldCheck,
  RotateCw,
  AlertCircle,
  Info,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronUp,
  Utensils,
  Bed,
  Users,
  ShieldAlert,
  Sliders,
  Check,
} from 'lucide-react';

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
    } catch (err: any) {
      console.error('Failed to load indoor air quality guidance:', err);
      setError(err?.message || 'Could not load indoor guidance. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [location?.name, location?.latitude, location?.longitude]);

  useEffect(() => {
    fetchGuidance();
  }, [fetchGuidance]);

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
    } catch (err: any) {
      console.error('Failed to refresh indoor guidance:', err);
      setError(err?.message || 'Failed to refresh indoor guidance. Please try again.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleItem = async (item: IndoorActionItem) => {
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
      const response = await api.toggleIndoorItem(item.id, nextCompleted);
      if (response && response.data) {
        setPlan(response.data);
      }
    } catch (err: any) {
      console.error(`Failed to toggle indoor action item ${item.id}:`, err);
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

  const toggleRationale = (itemId: number) => {
    setExpandedRationales((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const getZoneMeta = (zone: IndoorZone) => {
    switch (zone) {
      case 'kitchen':
        return {
          label: 'Kitchen & Cooking',
          icon: Utensils,
          color: 'text-amber-600',
          bgColor: 'bg-amber-50',
          borderColor: 'border-amber-200',
        };
      case 'bedroom':
        return {
          label: 'Bedroom & Sleep',
          icon: Bed,
          color: 'text-indigo-600',
          bgColor: 'bg-indigo-50',
          borderColor: 'border-indigo-200',
        };
      case 'living_area':
        return {
          label: 'Living Area & Common',
          icon: Users,
          color: 'text-blue-600',
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200',
        };
      case 'cleaning':
        return {
          label: 'Cleaning & Dust Control',
          icon: Sparkles,
          color: 'text-emerald-600',
          bgColor: 'bg-emerald-50',
          borderColor: 'border-emerald-200',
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

  const getVentilationBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('cross-ventilation') || s.includes('brief') || s.includes('natural')) {
      return {
        label: status,
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        icon: Wind,
        indicatorColor: 'bg-emerald-500',
      };
    }
    if (s.includes('midday') || s.includes('controlled')) {
      return {
        label: status,
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
        icon: Wind,
        indicatorColor: 'bg-amber-500',
      };
    }
    if (s.includes('recirculation') || s.includes('purifier')) {
      return {
        label: status,
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
        icon: Sliders,
        indicatorColor: 'bg-purple-500',
      };
    }
    return {
      label: status,
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
      icon: ShieldAlert,
      indicatorColor: 'bg-rose-500',
    };
  };

  const filteredItems = plan
    ? activeZoneFilter === 'all'
      ? plan.items
      : plan.items.filter((i) => i.zone === activeZoneFilter)
    : [];

  const formattedDate = new Date().toLocaleDateString('en-US', {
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
            <div className="h-6 w-56 bg-slate-200 rounded" />
            <div className="h-4 w-80 bg-slate-100 rounded" />
          </div>
          <div className="h-10 w-36 bg-slate-200 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-48 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm" />
          <div className="h-48 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm" />
        </div>
        <div className="h-64 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm" />
      </div>
    );
  }

  const ventMeta = getVentilationBadge(plan?.ventilation_status || 'Keep Sealed');

  return (
    <div className="space-y-6">
      {/* Top Banner & Header Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
              <Home className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                  Indoor Air Quality Optimizer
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
                    Rule-Based Advisory
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Evidence-based ventilation advisories, purifier management, and room-by-room particulate control.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 self-start md:self-auto">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
              title="Refresh indoor recommendations with live telemetry"
            >
              <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh Guidance'}</span>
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
            <span className="font-semibold text-slate-700">Outdoor US AQI:</span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold border border-amber-200">
              {plan?.environmental_context?.aqi ?? airQuality?.aqi ?? 'N/A'} (
              {plan?.environmental_context?.aqi_category ?? airQuality?.category ?? 'Moderate'})
            </span>
            <span>•</span>
            <span className="font-semibold text-slate-700">Outdoor PM2.5:</span>
            <span className="font-medium text-slate-800">
              {plan?.environmental_context?.pm25 ?? airQuality?.pm25 ?? 'N/A'} µg/m³
            </span>
            <span>•</span>
            <span className="font-semibold text-slate-700">Weather:</span>
            <span className="text-slate-700">
              {plan?.environmental_context?.temperature ?? weather?.temperature ?? 28}°C,{' '}
              {plan?.environmental_context?.weather_description ?? weather?.weather_description ?? 'Fair'}
            </span>
          </div>

          <div className="text-slate-400 text-[11px]">
            Target Date: {plan?.plan_date || 'Today'}
          </div>
        </div>
      </div>

      {/* Modeled Guidance Safety Disclosure Banner */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 text-xs text-slate-600 flex items-start gap-3 shadow-sm">
        <Info className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-slate-900 font-semibold">Modeled Guidance Disclosure: </strong>
          {plan?.safety_disclosure ||
            'Recommendations are derived from live outdoor atmospheric telemetry and lifestyle profile factors. PavitraAir does not assume physical indoor hardware sensors are installed. Interventions provide preventive behavioral exposure-reduction guidance.'}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchGuidance}
            className="text-xs font-bold underline hover:no-underline text-rose-900 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Two Column Strategy Cards: Ventilation Advisory & Purifier Strategy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Live Outdoor-to-Indoor Ventilation Advisory */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Wind className="w-5 h-5 text-emerald-600" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  Window & Ventilation Advisory
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${ventMeta.badgeClass}`}
              >
                <span className={`w-2 h-2 rounded-full ${ventMeta.indicatorColor} animate-pulse`} />
                {ventMeta.label}
              </span>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed mt-2">
              {plan?.ventilation_summary ||
                'Keep windows closed to protect against outdoor fine particulate intrusion.'}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>Outdoor PM2.5: {plan?.environmental_context?.pm25 ?? 42} µg/m³</span>
            <span>Outdoor AQI: {plan?.environmental_context?.aqi ?? 110}</span>
          </div>
        </div>

        {/* Card 2: Purifier & Filtration Strategy */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-indigo-600" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  Filtration & Barrier Strategy
                </h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Personalized Routine
              </span>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed mt-2">
              {plan?.purifier_strategy_summary ||
                'Maintain indoor air containment, inspect room sealing, and eliminate indoor combustion.'}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <span>Scientific principle: Clean air delivery rate (CADR) + source elimination.</span>
          </div>
        </div>
      </div>

      {/* Progress & Completion Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Indoor Checklist Progress
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {plan?.completed_items ?? 0} of {plan?.total_items ?? 0} interventions executed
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
                ? 'In Progress'
                : 'Pending'}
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
      </div>

      {/* Zone Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveZoneFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            activeZoneFilter === 'all'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          All Zones ({plan?.total_items || 4})
        </button>
        <button
          onClick={() => setActiveZoneFilter('kitchen')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeZoneFilter === 'kitchen'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Utensils className="w-3.5 h-3.5" />
          Kitchen & Cooking
        </button>
        <button
          onClick={() => setActiveZoneFilter('bedroom')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeZoneFilter === 'bedroom'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Bed className="w-3.5 h-3.5" />
          Bedroom & Sleep
        </button>
        <button
          onClick={() => setActiveZoneFilter('living_area')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeZoneFilter === 'living_area'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Living Area
        </button>
        <button
          onClick={() => setActiveZoneFilter('cleaning')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeZoneFilter === 'cleaning'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Cleaning & Dust
        </button>
      </div>

      {/* Room Action Items List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Room-Specific Checklist</h3>
          <span className="text-xs text-slate-500 font-medium">
            {filteredItems.filter((i) => i.is_completed).length} of {filteredItems.length} completed
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No interventions found for this zone.
            </div>
          ) : (
            filteredItems.map((item) => {
              const zoneMeta = getZoneMeta(item.zone);
              const ZoneIcon = zoneMeta.icon;
              const isToggling = togglingItems[item.id];
              const isRationaleExpanded = expandedRationales[item.id];

              return (
                <div
                  key={item.id}
                  className={`p-4 sm:p-5 transition-colors ${
                    item.is_completed ? 'bg-emerald-50/20' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    {/* Checkbox button */}
                    <button
                      onClick={() => handleToggleItem(item)}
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

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        {getPriorityBadge(item.priority)}
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${zoneMeta.bgColor} ${zoneMeta.color} ${zoneMeta.borderColor}`}
                        >
                          <ZoneIcon className="w-3 h-3" />
                          {zoneMeta.label}
                        </span>
                      </div>

                      <h4
                        className={`text-sm font-bold text-slate-900 transition-all ${
                          item.is_completed ? 'line-through text-slate-400' : ''
                        }`}
                      >
                        {item.title}
                      </h4>

                      <p
                        className={`text-xs text-slate-600 mt-1 leading-relaxed ${
                          item.is_completed ? 'text-slate-400' : ''
                        }`}
                      >
                        {item.description}
                      </p>

                      {item.action && (
                        <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs text-slate-700 font-medium flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-slate-900">Recommended Action: </strong>
                            {item.action}
                          </span>
                        </div>
                      )}

                      {item.rationale && (
                        <div className="mt-2">
                          <button
                            onClick={() => toggleRationale(item.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors cursor-pointer"
                          >
                            <Info className="w-3 h-3 text-emerald-600" />
                            <span>Scientific Rationale</span>
                            {isRationaleExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>

                          {isRationaleExpanded && (
                            <div className="mt-1.5 p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-100 text-xs text-slate-600 leading-relaxed">
                              <span className="font-semibold text-emerald-900">Why this matters: </span>
                              {item.rationale}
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
    </div>
  );
};
