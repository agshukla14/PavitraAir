import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ImpactSummaryResponse,
  EmissionFactorItem,
  SustainabilityActionLog,
  LogActionRequest,
  LocationItem,
} from '../../types';
import { api } from '../../services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  LineChart as LineChartIcon,
  Leaf,
  Trees,
  TrendingDown,
  Car,
  Bus,
  Bike,
  Footprints,
  Zap,
  RotateCw,
  AlertCircle,
  Info,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Plus,
  Check,
  ChevronDown,
  ChevronUp,
  Calculator,
  ArrowRight,
  Flame,
} from 'lucide-react';

interface ImpactTrackerProps {
  location?: LocationItem;
}

const MODE_ICONS: Record<string, React.ElementType> = {
  petrol_car: Car,
  diesel_car: Car,
  two_wheeler: Bike,
  carpool: UsersIcon,
  electric_vehicle: Zap,
  diesel_bus: Bus,
  metro_rail: TrainIcon,
  cycling: Bike,
  walking: Footprints,
};

function UsersIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function TrainIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="4" y="3" width="16" height="16" rx="2" />
      <path d="M4 11h16" />
      <path d="M12 3v8" />
      <path d="m8 19-2 3" />
      <path d="m16 19 2 3" />
      <circle cx="8" cy="15" r="1" />
      <circle cx="16" cy="15" r="1" />
    </svg>
  );
}

export const ImpactTracker: React.FC<ImpactTrackerProps> = ({ location }) => {
  const [data, setData] = useState<ImpactSummaryResponse | null>(null);
  const [factors, setFactors] = useState<EmissionFactorItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Accordion state
  const [showMethodology, setShowMethodology] = useState<boolean>(false);

  // Quick Calculator state
  const [calcBaseline, setCalcBaseline] = useState<string>('petrol_car');
  const [calcAlternative, setCalcAlternative] = useState<string>('metro_rail');
  const [calcDistance, setCalcDistance] = useState<number>(12);

  // Action Logging form state
  const [logFormOpen, setLogFormOpen] = useState<boolean>(false);
  const [logBaseline, setLogBaseline] = useState<string>('petrol_car');
  const [logSwitched, setLogSwitched] = useState<string>('metro_rail');
  const [logDistance, setLogDistance] = useState<number>(12);
  const [logTitle, setLogTitle] = useState<string>('');
  const [logNote, setLogNote] = useState<string>('');
  const [submittingLog, setSubmittingLog] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchImpactData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryRes, factorsRes] = await Promise.all([
        api.getImpactSummary(),
        api.getEmissionFactors().catch(() => ({ data: [] as EmissionFactorItem[] })),
      ]);

      if (summaryRes && summaryRes.data) {
        setData(summaryRes.data);
        if (summaryRes.data.baseline?.baseline_mode) {
          setCalcBaseline(summaryRes.data.baseline.baseline_mode);
          setLogBaseline(summaryRes.data.baseline.baseline_mode);
        }
        if (summaryRes.data.baseline?.one_way_km) {
          setCalcDistance(Math.round(summaryRes.data.baseline.one_way_km));
          setLogDistance(Math.round(summaryRes.data.baseline.one_way_km));
        }
      } else {
        setError('Unable to load environmental impact summary.');
      }

      if (factorsRes && factorsRes.data) {
        setFactors(factorsRes.data);
      }
    } catch (err: any) {
      console.error('Failed to load impact data:', err);
      setError(err?.message || 'Could not load environmental impact data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchImpactData();
  }, [fetchImpactData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const summaryRes = await api.getImpactSummary();
      if (summaryRes && summaryRes.data) {
        setData(summaryRes.data);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to refresh impact data.');
    } finally {
      setRefreshing(false);
    }
  };

  // Calculator instant math
  const factorMap = useMemo(() => {
    const map: Record<string, number> = {
      petrol_car: 0.17,
      diesel_car: 0.171,
      two_wheeler: 0.055,
      carpool: 0.085,
      electric_vehicle: 0.045,
      diesel_bus: 0.035,
      metro_rail: 0.015,
      cycling: 0.0,
      walking: 0.0,
    };
    factors.forEach((f) => {
      map[f.mode_key] = f.factor_kg_co2_per_km;
    });
    return map;
  }, [factors]);

  const calcBaselineFactor = factorMap[calcBaseline] ?? 0.17;
  const calcAlternativeFactor = factorMap[calcAlternative] ?? 0.015;
  const calcBaselineCo2 = Number((calcDistance * calcBaselineFactor).toFixed(2));
  const calcAlternativeCo2 = Number((calcDistance * calcAlternativeFactor).toFixed(2));
  const calcSavedCo2 = Number(Math.max(0, calcBaselineCo2 - calcAlternativeCo2).toFixed(2));

  // Quick action log submit
  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (logDistance <= 0) {
      setError('Distance must be greater than 0 km.');
      return;
    }
    setSubmittingLog(true);
    setError(null);
    try {
      const payload: LogActionRequest = {
        baseline_mode: logBaseline,
        switched_mode: logSwitched,
        distance_km: logDistance,
        title: logTitle.trim() || undefined,
        note: logNote.trim() || undefined,
        action_type: 'commute_switch',
      };
      const res = await api.logSustainabilityAction(payload);
      if (res && res.data) {
        setSuccessMessage(`Logged! Saved ${res.data.co2_saved_kg.toFixed(2)} kg CO₂e.`);
        setTimeout(() => setSuccessMessage(null), 4000);
        // Refresh summary
        const summaryRes = await api.getImpactSummary();
        if (summaryRes?.data) {
          setData(summaryRes.data);
        }
        setLogTitle('');
        setLogNote('');
        setLogFormOpen(false);
      }
    } catch (err: any) {
      console.error('Failed to log sustainability action:', err);
      setError(err?.message || 'Failed to record sustainability action.');
    } finally {
      setSubmittingLog(false);
    }
  };

  // Delete action log
  const handleDeleteLog = async (logId: number) => {
    if (!window.confirm('Are you sure you want to delete this recorded action?')) return;
    setDeletingId(logId);
    setError(null);
    try {
      await api.deleteSustainabilityAction(logId);
      setSuccessMessage('Action log deleted.');
      setTimeout(() => setSuccessMessage(null), 3000);
      const summaryRes = await api.getImpactSummary();
      if (summaryRes?.data) {
        setData(summaryRes.data);
      }
    } catch (err: any) {
      console.error('Failed to delete action log:', err);
      setError(err?.message || 'Could not delete action log.');
    } finally {
      setDeletingId(null);
    }
  };

  // Prepare chart data
  const chartData = useMemo(() => {
    if (!data?.mode_comparisons) return [];
    return data.mode_comparisons.map((item) => ({
      name: item.display_name.split(' (')[0],
      fullName: item.display_name,
      annualCo2: item.annual_co2_kg,
      savings: item.potential_annual_savings_kg,
      isBaseline: item.is_user_baseline,
      factor: item.factor_kg_co2_per_km,
      category: item.category,
    }));
  }, [data?.mode_comparisons]);

  const maxPotentialSavings = useMemo(() => {
    if (!data?.mode_comparisons) return 0;
    return Math.max(...data.mode_comparisons.map((m) => m.potential_annual_savings_kg), 0);
  }, [data?.mode_comparisons]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in-50 duration-200">
      {/* 1. Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <LineChartIcon className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Environmental Impact Calculator
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                Empirical CEA/IPCC Factors
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Quantify personal mobility carbon emissions, model modal shift savings, and log verified eco-actions.
            </p>
            {location && (
              <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Active Profile Station: {location.display_name || location.name}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <button
            onClick={() => {
              setLogBaseline(calcBaseline);
              setLogSwitched(calcAlternative);
              setLogDistance(calcDistance);
              setLogFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Eco-Trip</span>
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            aria-label="Refresh environmental impact data"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-60"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 font-semibold"
          >
            ✕
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">Notice: </span>
            {error}
          </div>
          <button
            onClick={() => setError(null)}
            className="text-amber-700 hover:text-amber-900 font-semibold text-xs ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !data ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <RotateCw className="w-8 h-8 animate-spin text-emerald-600" />
          <span className="text-xs font-medium text-slate-500">
            Calculating carbon footprint and commute baseline...
          </span>
        </div>
      ) : data ? (
        <>
          {/* 2. KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: User Baseline */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
                <span>Baseline Commute</span>
                <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
                  <Car className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 tracking-tight">
                  {data.baseline.weekly_co2_kg.toFixed(1)}
                </span>
                <span className="text-xs text-slate-500 font-medium">kg CO₂e / week</span>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="font-semibold text-slate-700 truncate max-w-[130px]">
                  {data.baseline.baseline_display_name}
                </span>
                <span>{data.baseline.annual_co2_kg.toFixed(0)} kg / year</span>
              </div>
            </div>

            {/* Card 2: Cumulative Logged Savings */}
            <div className="bg-white rounded-2xl border border-emerald-200/80 p-5 shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-white to-emerald-50/30">
              <div className="flex items-center justify-between text-emerald-700 text-xs font-medium mb-2">
                <span>Logged CO₂ Savings</span>
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                  <TrendingDown className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-emerald-700 tracking-tight">
                  {data.total_co2_saved_kg.toFixed(1)}
                </span>
                <span className="text-xs text-emerald-600 font-medium">kg CO₂e saved</span>
              </div>
              <div className="mt-3 pt-3 border-t border-emerald-100/80 flex items-center justify-between text-[11px] text-slate-600">
                <span>{data.total_distance_km.toFixed(1)} km recorded</span>
                <span className="font-semibold text-emerald-700">
                  {data.total_actions_logged} {data.total_actions_logged === 1 ? 'action' : 'actions'}
                </span>
              </div>
            </div>

            {/* Card 3: Ecological Equivalence */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
                <span>Tree Seedling Benchmark</span>
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                  <Trees className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 tracking-tight">
                  {data.tree_seedlings_equivalent.toFixed(1)}
                </span>
                <span className="text-xs text-slate-500 font-medium">seedlings</span>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-tight">
                Sequestered over 10 yrs (US EPA ~21.77 kg/seedling)
              </div>
            </div>

            {/* Card 4: Potential Shift Reduction */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
                <span>Max Shift Potential</span>
                <span className="p-1.5 rounded-lg bg-teal-100 text-teal-700">
                  <Leaf className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-teal-700 tracking-tight">
                  {maxPotentialSavings.toFixed(0)}
                </span>
                <span className="text-xs text-slate-500 font-medium">kg CO₂e / yr</span>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                <span>By adopting active/transit modes</span>
                <span className="text-teal-600 font-semibold">100% possible</span>
              </div>
            </div>
          </div>

          {/* 3. Interactive Commute Shift Comparison (Chart + Table) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Chart Area */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Flame className="w-4 h-4 text-emerald-600" />
                    Annual Emissions Comparison by Transit Mode
                  </h2>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Based on {data.baseline.weekly_km.toFixed(0)} km / week
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  Visualizes your current commute vs. alternate urban mobility options over a standard 48-week working year.
                </p>
              </div>

              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                    <XAxis
                      dataKey="name"
                      angle={-30}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 10, fill: '#64748b' }}
                      height={45}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#64748b' }}
                      unit=" kg"
                    />
                    <Tooltip
                      formatter={(value: any, _name: any, item: any) => [
                        `${Number(value).toFixed(1)} kg CO₂e / yr`,
                        item.payload.isBaseline ? 'Current Baseline' : 'Annual Footprint',
                      ]}
                      labelFormatter={(_label, payload) => {
                        if (payload && payload.length > 0) {
                          const p = payload[0].payload;
                          return `${p.fullName} (${(p.factor * 1000).toFixed(0)} g CO₂e/km)`;
                        }
                        return '';
                      }}
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '12px',
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="annualCo2" radius={[6, 6, 0, 0]}>
                      {chartData.map((entry, index) => {
                        let fillColor = '#10b981'; // default emerald for clean
                        if (entry.isBaseline) {
                          fillColor = '#f59e0b'; // amber for baseline
                        } else if (entry.category === 'private_motor') {
                          fillColor = '#94a3b8'; // slate for high motor
                        } else if (entry.category === 'public_transit') {
                          fillColor = '#06b6d4'; // cyan for bus/metro
                        } else if (entry.category === 'active_mobility') {
                          fillColor = '#10b981'; // vibrant emerald for zero tailpipe
                        }
                        return <Cell key={`cell-${index}`} fill={fillColor} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-center gap-4 text-[11px] text-slate-500 pt-3 border-t border-slate-100 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span>Your Baseline</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                  <span>Private Motor</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-500"></span>
                  <span>Public Transit</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span>Active Mobility / Zero Tailpipe</span>
                </span>
              </div>
            </div>

            {/* Mode Matrix Table */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 mb-1">
                  Modal Shift Potential Matrix
                </h2>
                <p className="text-xs text-slate-500 mb-3">
                  Annual savings compared against your saved commute baseline ({data.baseline.baseline_display_name}).
                </p>

                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {data.mode_comparisons.map((mode) => {
                    const ModeIcon = MODE_ICONS[mode.mode_key] || Car;
                    return (
                      <div
                        key={mode.mode_key}
                        className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                          mode.is_user_baseline
                            ? 'bg-amber-50/60 border-amber-200 text-slate-900'
                            : 'bg-slate-50/60 hover:bg-slate-100/60 border-slate-200/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`p-1.5 rounded-lg shrink-0 ${
                              mode.is_user_baseline
                                ? 'bg-amber-100 text-amber-700'
                                : mode.category === 'active_mobility'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            <ModeIcon className="w-4 h-4" />
                          </div>
                          <div className="truncate">
                            <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                              <span className="truncate">{mode.display_name}</span>
                              {mode.is_user_baseline && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 text-amber-800 shrink-0">
                                  Current
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {(mode.factor_kg_co2_per_km * 1000).toFixed(0)} g CO₂e/km
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {mode.is_user_baseline ? (
                            <div className="text-xs font-bold text-amber-800">
                              {mode.annual_co2_kg.toFixed(0)} kg/yr
                            </div>
                          ) : mode.potential_annual_savings_kg > 0 ? (
                            <div>
                              <div className="text-xs font-bold text-emerald-600">
                                -{mode.potential_annual_savings_kg.toFixed(0)} kg/yr
                              </div>
                              <div className="text-[9px] text-emerald-700 font-medium">
                                Save {(
                                  (mode.potential_annual_savings_kg / (data.baseline.annual_co2_kg || 1)) *
                                  100
                                ).toFixed(0)}%
                              </div>
                            </div>
                          ) : (
                            <div className="text-xs text-slate-400">
                              +{Math.abs(mode.potential_annual_savings_kg).toFixed(0)} kg/yr
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                <span>Calculated for a 48-week work year</span>
                <span className="font-medium text-slate-700">10 trips / week</span>
              </div>
            </div>
          </div>

          {/* 4. Interactive Trip / Commute Calculator */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-bold tracking-tight">
                  Single-Trip Shift Simulator
                </h2>
              </div>
              <span className="text-xs text-slate-300">
                Instantly compute CO₂ savings for any journey
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              {/* Baseline Mode Picker */}
              <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
                <label className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block mb-1">
                  1. From (Baseline Mode)
                </label>
                <select
                  value={calcBaseline}
                  onChange={(e) => setCalcBaseline(e.target.value)}
                  className="w-full bg-slate-900 text-xs font-semibold text-white rounded-lg p-2 border border-slate-600 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="petrol_car">Petrol Car (170 g/km)</option>
                  <option value="diesel_car">Diesel Car (171 g/km)</option>
                  <option value="two_wheeler">Two-Wheeler / Scooter (55 g/km)</option>
                  <option value="carpool">Carpool (85 g/km)</option>
                </select>
                <div className="text-[10px] text-slate-400 mt-1.5">
                  Emits: <span className="text-amber-400 font-bold">{calcBaselineCo2} kg CO₂e</span>
                </div>
              </div>

              {/* Switched Mode Picker */}
              <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
                <label className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block mb-1">
                  2. To (Low-Carbon Mode)
                </label>
                <select
                  value={calcAlternative}
                  onChange={(e) => setCalcAlternative(e.target.value)}
                  className="w-full bg-slate-900 text-xs font-semibold text-white rounded-lg p-2 border border-slate-600 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="metro_rail">Metro Rail (15 g/km)</option>
                  <option value="diesel_bus">Diesel City Bus (35 g/km)</option>
                  <option value="electric_vehicle">Electric Vehicle (45 g/km)</option>
                  <option value="carpool">Carpool (85 g/km)</option>
                  <option value="cycling">Cycling (0 g/km)</option>
                  <option value="walking">Walking (0 g/km)</option>
                </select>
                <div className="text-[10px] text-slate-400 mt-1.5">
                  Emits: <span className="text-cyan-400 font-bold">{calcAlternativeCo2} kg CO₂e</span>
                </div>
              </div>

              {/* Distance Slider & Input */}
              <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    3. Trip Distance
                  </label>
                  <span className="text-xs font-bold text-emerald-400">{calcDistance} km</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="60"
                  value={calcDistance}
                  onChange={(e) => setCalcDistance(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                  <span>1 km</span>
                  <span>30 km</span>
                  <span>60 km</span>
                </div>
              </div>
            </div>

            {/* Calculated Result Banner */}
            <div className="mt-4 pt-4 border-t border-slate-700/80 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <TrendingDown className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <div className="text-xs text-slate-300">
                    Net Reduction For This Single Trip:
                  </div>
                  <div className="text-lg font-bold text-emerald-400 flex items-center gap-1.5">
                    <span>+{calcSavedCo2} kg CO₂e Saved</span>
                    {calcBaselineCo2 > 0 && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                        {Math.round((calcSavedCo2 / calcBaselineCo2) * 100)}% cleaner
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setLogBaseline(calcBaseline);
                  setLogSwitched(calcAlternative);
                  setLogDistance(calcDistance);
                  setLogTitle(`Switched to ${calcAlternative.replace('_', ' ')} for ${calcDistance}km`);
                  setLogFormOpen(true);
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
              >
                <span>Record In My Log</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 5. Quick-Log Form Modal / Section */}
          {logFormOpen && (
            <div className="bg-white rounded-2xl border border-emerald-300 p-5 shadow-md animate-in fade-in duration-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  Log a Sustainable Trip Action
                </h3>
                <button
                  onClick={() => setLogFormOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  ✕ Close
                </button>
              </div>

              <form onSubmit={handleLogSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      From (Baseline Mode)
                    </label>
                    <select
                      value={logBaseline}
                      onChange={(e) => setLogBaseline(e.target.value)}
                      className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="petrol_car">Petrol Car (170 g/km)</option>
                      <option value="diesel_car">Diesel Car (171 g/km)</option>
                      <option value="two_wheeler">Two-Wheeler (55 g/km)</option>
                      <option value="carpool">Carpool (85 g/km)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      To (Switched Mode)
                    </label>
                    <select
                      value={logSwitched}
                      onChange={(e) => setLogSwitched(e.target.value)}
                      className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="metro_rail">Metro Rail (15 g/km)</option>
                      <option value="diesel_bus">Diesel City Bus (35 g/km)</option>
                      <option value="electric_vehicle">Electric Vehicle (45 g/km)</option>
                      <option value="carpool">Carpool (85 g/km)</option>
                      <option value="cycling">Cycling (0 g/km)</option>
                      <option value="walking">Walking (0 g/km)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Distance (km)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="1000"
                      value={logDistance}
                      onChange={(e) => setLogDistance(Number(e.target.value))}
                      className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Action Title (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Commute to Office by Metro"
                      value={logTitle}
                      onChange={(e) => setLogTitle(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Personal Note (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Avoided highway traffic and bad smog morning"
                      value={logNote}
                      onChange={(e) => setLogNote(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setLogFormOpen(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingLog}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {submittingLog ? (
                      <>
                        <RotateCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Recording...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Action to History</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 6. Recent Action Logs History Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Recorded Sustainability Action History
                </h3>
                <p className="text-xs text-slate-500">
                  User-logged trips and switches contributing to your cumulative clean-air impact.
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                {data.recent_logs.length} Recorded
              </span>
            </div>

            {data.recent_logs.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                <Leaf className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="font-semibold text-slate-700">No sustainable trips logged yet.</p>
                <p className="mt-1">
                  Use the Single-Trip Simulator above to test a mode switch, then click &ldquo;Record In My Log&rdquo;!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Trip / Action</th>
                      <th className="py-2.5 px-3">Switch Transition</th>
                      <th className="py-2.5 px-3">Distance</th>
                      <th className="py-2.5 px-3">CO₂ Saved</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recent_logs.map((log: SustainabilityActionLog) => (
                      <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                          {new Date(log.logged_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800">{log.title}</div>
                          {log.note && (
                            <div className="text-[11px] text-slate-500 italic truncate max-w-xs">
                              &ldquo;{log.note}&rdquo;
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                            <span>{log.baseline_mode.replace('_', ' ')}</span>
                            <ArrowRight className="w-3 h-3 text-emerald-600" />
                            <span className="font-bold text-emerald-700">
                              {log.switched_mode.replace('_', ' ')}
                            </span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap font-medium">
                          {log.distance_km.toFixed(1)} km
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            +{log.co2_saved_kg.toFixed(2)} kg
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleDeleteLog(log.id)}
                            disabled={deletingId === log.id}
                            className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors disabled:opacity-50"
                            title="Delete this entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 7. Mandatory Scientific Distinction Callout */}
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-300 text-xs text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Scientific Distinction: Greenhouse Gas (CO₂e) vs. Local Particulate Exposure (PM2.5 / PM10)</span>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              {data.scientific_distinction_note}
            </p>
          </div>

          {/* 8. Methodology & Emission Factors Disclosure Accordion */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
            <button
              onClick={() => setShowMethodology(!showMethodology)}
              className="w-full flex items-center justify-between text-left text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-emerald-600" />
                <span>Transparent Methodology & Indian Urban Emission Factors</span>
              </div>
              {showMethodology ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {showMethodology && (
              <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-3 animate-in fade-in">
                <p className="text-[11px] leading-relaxed text-slate-500">
                  {data.methodology_disclosure}
                </p>

                {factors.length > 0 && (
                  <div className="overflow-x-auto mt-2">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-300 text-slate-700 font-semibold">
                          <th className="py-1 px-2">Mobility Mode</th>
                          <th className="py-1 px-2">Factor (kg CO₂e/p-km)</th>
                          <th className="py-1 px-2">Factor (g CO₂e/p-km)</th>
                          <th className="py-1 px-2">Scientific Basis / Source</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {factors.map((f) => (
                          <tr key={f.mode_key}>
                            <td className="py-1 px-2 font-medium text-slate-800">{f.display_name}</td>
                            <td className="py-1 px-2 font-mono text-emerald-700">
                              {f.factor_kg_co2_per_km.toFixed(3)}
                            </td>
                            <td className="py-1 px-2 font-mono">
                              {(f.factor_kg_co2_per_km * 1000).toFixed(0)} g
                            </td>
                            <td className="py-1 px-2 text-slate-500">{f.description}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};
