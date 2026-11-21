import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  SimulatorDefaultsResponse,
  SimulatorRunResponse,
  SimulatorScenarioRequest,
  ScenarioPreset,
  LocationItem,
  AirQualityData,
  WeatherData,
} from '../../types';
import { api } from '../../services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Sliders,
  Sparkles,
  RotateCw,
  TrendingDown,
  IndianRupee,
  ShieldAlert,
  ShieldCheck,
  Clock,
  Info,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Check,
} from 'lucide-react';

interface WhatIfSimulatorProps {
  location?: LocationItem;
  airQuality?: AirQualityData | null;
  weather?: WeatherData | null;
}

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({
  location,
  airQuality,
}) => {
  const [defaults, setDefaults] = useState<SimulatorDefaultsResponse | null>(null);
  const [simulation, setSimulation] = useState<SimulatorRunResponse | null>(null);
  const [loadingDefaults, setLoadingDefaults] = useState<boolean>(true);
  const [runningSimulation, setRunningSimulation] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  // Scenario form parameters
  const [baselineMode, setBaselineMode] = useState<string>('petrol_car');
  const [targetMode, setTargetMode] = useState<string>('metro_rail');
  const [oneWayKm, setOneWayKm] = useState<number>(12);
  const [workingDays, setWorkingDays] = useState<number>(5);
  const [wfhDays, setWfhDays] = useState<number>(0);
  const [peakAvoidance, setPeakAvoidance] = useState<boolean>(false);

  // Accordion
  const [showAssumptions, setShowAssumptions] = useState<boolean>(false);

  // Fetch initial defaults
  const fetchDefaults = useCallback(async () => {
    setLoadingDefaults(true);
    setError(null);
    try {
      const res = await api.getSimulatorDefaults({
        location: location?.name,
        latitude: location?.latitude,
        longitude: location?.longitude,
      });

      if (res && res.data) {
        const d = res.data;
        setDefaults(d);
        setBaselineMode(d.baseline_mode || 'petrol_car');
        setTargetMode(d.target_mode || 'metro_rail');
        setOneWayKm(Math.round(d.one_way_distance_km || 12));
        setWorkingDays(d.working_days_per_week || 5);
        setWfhDays(d.wfh_days_per_week || 0);
        setPeakAvoidance(d.peak_traffic_avoidance || false);

        // Run initial simulation
        const initialReq: SimulatorScenarioRequest = {
          baseline_mode: d.baseline_mode || 'petrol_car',
          target_mode: d.target_mode || 'metro_rail',
          one_way_distance_km: d.one_way_distance_km || 12,
          working_days_per_week: d.working_days_per_week || 5,
          wfh_days_per_week: d.wfh_days_per_week || 0,
          peak_traffic_avoidance: d.peak_traffic_avoidance || false,
          location_name: location?.name,
          latitude: location?.latitude,
          longitude: location?.longitude,
        };

        const simRes = await api.runSimulation(initialReq);
        if (simRes && simRes.data) {
          setSimulation(simRes.data);
        }
      }
    } catch (err: any) {
      console.error('Failed to load simulator defaults:', err);
      setError(err?.message || 'Could not load simulation defaults. Please retry.');
    } finally {
      setLoadingDefaults(false);
    }
  }, [location?.name, location?.latitude, location?.longitude]);

  useEffect(() => {
    fetchDefaults();
  }, [fetchDefaults]);

  // Execute simulation with current parameters
  const executeSimulation = useCallback(
    async (overrideParams?: Partial<SimulatorScenarioRequest>) => {
      setRunningSimulation(true);
      setError(null);
      try {
        const req: SimulatorScenarioRequest = {
          baseline_mode: overrideParams?.baseline_mode ?? baselineMode,
          target_mode: overrideParams?.target_mode ?? targetMode,
          one_way_distance_km: overrideParams?.one_way_distance_km ?? oneWayKm,
          working_days_per_week: overrideParams?.working_days_per_week ?? workingDays,
          wfh_days_per_week: overrideParams?.wfh_days_per_week ?? wfhDays,
          peak_traffic_avoidance: overrideParams?.peak_traffic_avoidance ?? peakAvoidance,
          location_name: location?.name,
          latitude: location?.latitude,
          longitude: location?.longitude,
        };

        const res = await api.runSimulation(req);
        if (res && res.data) {
          setSimulation(res.data);
        }
      } catch (err: any) {
        console.error('Simulation execution failed:', err);
        setError(err?.message || 'Failed to execute scenario simulation.');
      } finally {
        setRunningSimulation(false);
      }
    },
    [baselineMode, targetMode, oneWayKm, workingDays, wfhDays, peakAvoidance, location?.name, location?.latitude, location?.longitude]
  );

  // Apply a quick preset
  const handleApplyPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id);
    const newTarget = preset.target_mode === 'same_as_baseline' ? baselineMode : preset.target_mode;
    const newWfh = preset.wfh_days_per_week;
    const newPeak = preset.peak_traffic_avoidance;

    setTargetMode(newTarget);
    setWfhDays(newWfh);
    setPeakAvoidance(newPeak);

    executeSimulation({
      target_mode: newTarget,
      wfh_days_per_week: newWfh,
      peak_traffic_avoidance: newPeak,
    });
  };

  // Reset to default
  const handleReset = () => {
    if (defaults) {
      setActivePresetId(null);
      setBaselineMode(defaults.baseline_mode);
      setTargetMode(defaults.target_mode);
      setOneWayKm(Math.round(defaults.one_way_distance_km));
      setWorkingDays(defaults.working_days_per_week);
      setWfhDays(defaults.wfh_days_per_week);
      setPeakAvoidance(defaults.peak_traffic_avoidance);

      executeSimulation({
        baseline_mode: defaults.baseline_mode,
        target_mode: defaults.target_mode,
        one_way_distance_km: defaults.one_way_distance_km,
        working_days_per_week: defaults.working_days_per_week,
        wfh_days_per_week: defaults.wfh_days_per_week,
        peak_traffic_avoidance: defaults.peak_traffic_avoidance,
      });
    }
  };

  // Prepare side-by-side chart data
  const chartData = useMemo(() => {
    if (!simulation) return [];
    return [
      {
        category: 'Weekly Commute (km)',
        Baseline: simulation.baseline_weekly_km,
        Simulated: simulation.simulated_weekly_km,
      },
      {
        category: 'Annual CO₂e (kg / 10)',
        Baseline: Math.round(simulation.carbon.baseline_annual_co2_kg / 10),
        Simulated: Math.round(simulation.carbon.simulated_annual_co2_kg / 10),
      },
      {
        category: 'Monthly Cost (₹ / 100)',
        Baseline: Math.round(simulation.cost.baseline_monthly_cost_inr / 100),
        Simulated: Math.round(simulation.cost.simulated_monthly_cost_inr / 100),
      },
    ];
  }, [simulation]);

  // Exposure color styles
  const exposureStyles = useMemo(() => {
    const level = simulation?.exposure.exposure_level || 'moderate_risk';
    if (level === 'high_risk') {
      return {
        badgeBg: 'bg-rose-100 text-rose-800 border-rose-300',
        cardBg: 'bg-rose-50/70 border-rose-200',
        icon: ShieldAlert,
        iconColor: 'text-rose-600',
      };
    }
    if (level === 'elevated_risk') {
      return {
        badgeBg: 'bg-amber-100 text-amber-800 border-amber-300',
        cardBg: 'bg-amber-50/70 border-amber-200',
        icon: AlertCircle,
        iconColor: 'text-amber-600',
      };
    }
    return {
      badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      cardBg: 'bg-emerald-50/50 border-emerald-200',
      icon: ShieldCheck,
      iconColor: 'text-emerald-600',
    };
  }, [simulation?.exposure.exposure_level]);

  const ExposureIcon = exposureStyles.icon;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in-50 duration-200">
      {/* 1. Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Sliders className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                What-If Scenario Simulator
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Sparkles className="w-3 h-3 text-emerald-600" />
                Live Multi-Factor Trade-Off
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Model personal lifestyle shifts, remote work scaling, and commute adjustments to project carbon abatement, direct cost savings, and acute personal air exposure risk.
            </p>
            {location && (
              <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Location: {location.display_name || location.name}</span>
                {airQuality && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                    US AQI {airQuality.aqi} • {airQuality.category}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={handleReset}
            disabled={loadingDefaults || runningSimulation}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-60"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {/* Error Notice */}
      {error && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">Notice: </span>
            {error}
          </div>
          <button
            onClick={() => setError(null)}
            className="text-amber-700 hover:text-amber-900 font-semibold text-xs ml-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. Quick Preset Scenario Chips */}
      {defaults?.presets && defaults.presets.length > 0 && (
        <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Quick Scenario Presets</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {defaults.presets.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => handleApplyPreset(preset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                  }`}
                >
                  <span>{preset.title}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-normal ${
                      isActive ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {preset.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Interactive Scenario Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-600" />
              Custom Scenario Parameters
            </h2>
            <p className="text-xs text-slate-500">
              Adjust your commuting variables to evaluate immediate trade-offs against your baseline profile.
            </p>
          </div>
          <button
            onClick={() => executeSimulation()}
            disabled={runningSimulation}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm cursor-pointer disabled:opacity-60"
          >
            <RotateCw className={`w-3.5 h-3.5 ${runningSimulation ? 'animate-spin' : ''}`} />
            <span>{runningSimulation ? 'Calculating...' : 'Recalculate Scenario'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Baseline Mode */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              1. Baseline Commute Mode
            </label>
            <select
              value={baselineMode}
              onChange={(e) => {
                setActivePresetId(null);
                setBaselineMode(e.target.value);
              }}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
            >
              <option value="petrol_car">Petrol Car (170 g/km • ₹7.14/km)</option>
              <option value="diesel_car">Diesel Car (171 g/km • ₹5.29/km)</option>
              <option value="two_wheeler">Two-Wheeler / Scooter (55 g/km • ₹2.22/km)</option>
              <option value="carpool">Carpool (85 g/km • ₹3.57/km)</option>
            </select>
            <span className="text-[10px] text-slate-400">Your regular saved vehicle choice</span>
          </div>

          {/* Target Mode */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              2. Target / Simulated Mode
            </label>
            <select
              value={targetMode}
              onChange={(e) => {
                setActivePresetId(null);
                setTargetMode(e.target.value);
              }}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
            >
              <option value="metro_rail">Metro Rail (15 g/km • ₹2.50/km)</option>
              <option value="electric_vehicle">Electric Vehicle (45 g/km • ₹1.12/km)</option>
              <option value="diesel_bus">City Public Bus (35 g/km • ₹1.20/km)</option>
              <option value="carpool">Carpool (85 g/km • ₹3.57/km)</option>
              <option value="cycling">Cycling (0 g/km • ₹0.00/km)</option>
              <option value="walking">Walking (0 g/km • ₹0.00/km)</option>
              <option value="two_wheeler">Two-Wheeler (55 g/km • ₹2.22/km)</option>
              <option value="petrol_car">Petrol Car (170 g/km • ₹7.14/km)</option>
            </select>
            <span className="text-[10px] text-slate-400">The simulated mode to compare against</span>
          </div>

          {/* One-way Distance */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs font-semibold text-slate-700">
              <label>3. One-Way Distance</label>
              <span className="text-emerald-700 font-bold">{oneWayKm} km</span>
            </div>
            <input
              type="range"
              min="1"
              max="60"
              value={oneWayKm}
              onChange={(e) => {
                setActivePresetId(null);
                setOneWayKm(Number(e.target.value));
              }}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>1 km</span>
              <span>30 km</span>
              <span>60 km</span>
            </div>
          </div>

          {/* Working Days per Week */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs font-semibold text-slate-700">
              <label>4. Working Days / Week</label>
              <span className="text-slate-900 font-bold">{workingDays} days</span>
            </div>
            <input
              type="range"
              min="1"
              max="7"
              value={workingDays}
              onChange={(e) => {
                setActivePresetId(null);
                const val = Number(e.target.value);
                setWorkingDays(val);
                if (wfhDays > val) setWfhDays(val);
              }}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>1 day</span>
              <span>5 days</span>
              <span>7 days</span>
            </div>
          </div>

          {/* WFH Days per Week */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs font-semibold text-slate-700">
              <label>5. Work from Home (WFH)</label>
              <span className="text-emerald-700 font-bold">{wfhDays} days / wk</span>
            </div>
            <input
              type="range"
              min="0"
              max={workingDays}
              value={wfhDays}
              onChange={(e) => {
                setActivePresetId(null);
                setWfhDays(Number(e.target.value));
              }}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>0 (All in-office)</span>
              <span>{Math.round(workingDays / 2)} days</span>
              <span>{workingDays} (100% remote)</span>
            </div>
          </div>

          {/* Off-Peak Commute Toggle */}
          <div className="space-y-1.5 flex flex-col justify-center">
            <label className="text-xs font-semibold text-slate-700 block">
              6. Peak Rush Hour Avoidance
            </label>
            <label className="inline-flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer">
              <input
                type="checkbox"
                checked={peakAvoidance}
                onChange={(e) => {
                  setActivePresetId(null);
                  setPeakAvoidance(e.target.checked);
                }}
                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-800">Avoid 7–10 AM & 6–9 PM</span>
                <p className="text-[10px] text-slate-500">Bypasses ground-level thermal inversion smog peaks</p>
              </div>
            </label>
          </div>
        </div>

        {/* Live Distance Context */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <span>
              Simulating <strong className="text-slate-800">{workingDays - wfhDays} in-office days</strong> (
              {oneWayKm * 2 * Math.max(0, workingDays - wfhDays)} km/wk) vs.{' '}
              <strong className="text-slate-800">{workingDays * 2 * oneWayKm} km/wk</strong> baseline.
            </span>
          </div>
          <button
            onClick={() => executeSimulation()}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            Apply Changes →
          </button>
        </div>
      </div>

      {/* 4. Outcomes Section */}
      {loadingDefaults && !simulation ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <RotateCw className="w-8 h-8 animate-spin text-emerald-600" />
          <span className="text-xs font-medium text-slate-500">
            Running scenario simulation across emission and cost models...
          </span>
        </div>
      ) : simulation ? (
        <>
          {/* Outcome KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Card 1: Carbon Reduction */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-white to-emerald-50/20">
              <div className="flex items-center justify-between text-emerald-700 text-xs font-medium mb-2">
                <span>Annual Carbon Abatement</span>
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                  <TrendingDown className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-emerald-700 tracking-tight">
                  {simulation.carbon.annual_co2_saved_kg.toFixed(1)}
                </span>
                <span className="text-xs text-emerald-600 font-medium">kg CO₂e / yr</span>
              </div>
              <div className="mt-3 pt-3 border-t border-emerald-100 flex items-center justify-between text-xs text-slate-600">
                <span className="font-semibold text-emerald-700">
                  {simulation.carbon.percentage_co2_reduction.toFixed(1)}% reduction
                </span>
                <span className="text-[11px] text-slate-500">
                  ~{simulation.carbon.tree_seedlings_equivalent} tree seedlings
                </span>
              </div>
            </div>

            {/* Card 2: Cost Savings */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-white to-teal-50/20">
              <div className="flex items-center justify-between text-teal-700 text-xs font-medium mb-2">
                <span>Estimated Annual Cost Savings</span>
                <span className="p-1.5 rounded-lg bg-teal-100 text-teal-700">
                  <IndianRupee className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-teal-700 tracking-tight">
                  ₹{Math.max(0, simulation.cost.annual_cost_savings_inr).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </span>
                <span className="text-xs text-teal-600 font-medium">/ year</span>
              </div>
              <div className="mt-3 pt-3 border-t border-teal-100 flex items-center justify-between text-xs text-slate-600">
                <span className="font-semibold text-teal-700">
                  Save ₹{Math.max(0, simulation.cost.monthly_cost_savings_inr).toFixed(0)} / mo
                </span>
                <span className="text-[11px] text-slate-500">
                  {simulation.cost.percentage_cost_reduction.toFixed(0)}% cost reduction
                </span>
              </div>
            </div>

            {/* Card 3: Personal Inhalation & Health Exposure */}
            <div className={`rounded-2xl border p-5 shadow-sm transition-all ${exposureStyles.cardBg}`}>
              <div className="flex items-center justify-between text-xs font-medium mb-2">
                <span className="font-bold text-slate-800">Personal Exposure Impact</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${exposureStyles.badgeBg}`}>
                  {simulation.exposure.exposure_badge}
                </span>
              </div>
              <div className="flex items-start gap-2.5 my-1.5">
                <ExposureIcon className={`w-5 h-5 shrink-0 mt-0.5 ${exposureStyles.iconColor}`} />
                <div className="text-xs font-bold text-slate-900 leading-snug">
                  {simulation.exposure.exposure_title}
                </div>
              </div>
              <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">
                {simulation.exposure.exposure_warning}
              </p>
              {simulation.exposure.peak_traffic_benefit && (
                <div className="mt-2.5 pt-2 border-t border-slate-200/60 text-[10px] text-emerald-800 font-medium">
                  {simulation.exposure.peak_traffic_benefit}
                </div>
              )}
            </div>
          </div>

          {/* 5. Comparative Recharts Visualization & Transition Advice */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Visual Comparative Chart */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-emerald-600" />
                  Baseline vs. Simulated Outcome Comparison
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Visualizes distance, carbon footprint, and direct monthly operating costs side-by-side.
                </p>
              </div>

              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
                    <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '12px',
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    <Bar dataKey="Baseline" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Simulated" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>Baseline: {simulation.baseline_display_name}</span>
                <span>Simulated: {simulation.target_display_name}</span>
              </div>
            </div>

            {/* Transition Guidance Card */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    Practical Transition Roadmap
                  </h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {simulation.generation_source === 'gemini' ? 'Gemini AI Advisory' : 'Clean-Air Guidance'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-3">
                  Tailored recommendations to safely and smoothly adopt this simulated schedule:
                </p>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
                  {simulation.transition_advice}
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex items-start gap-2 text-xs text-slate-600">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Health Defense:</strong> {simulation.exposure.health_recommendation}</span>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-slate-600">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Cost Basis:</strong> {simulation.cost.cost_disclaimer}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                Inhalation factor: {simulation.exposure.inhalation_factor_comparison}
              </div>
            </div>
          </div>

          {/* 6. Assumptions & Uncertainty Methodology Accordion */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
            <button
              onClick={() => setShowAssumptions(!showAssumptions)}
              className="w-full flex items-center justify-between text-left text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-emerald-600" />
                <span>Simulation Assumptions & Indian Urban Cost Benchmarks</span>
              </div>
              {showAssumptions ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {showAssumptions && (
              <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-3 animate-in fade-in">
                <p className="text-[11px] leading-relaxed text-slate-500">
                  {simulation.methodology_notes}
                </p>

                {simulation.assumptions.length > 0 && (
                  <div className="overflow-x-auto mt-2">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-300 text-slate-700 font-semibold">
                          <th className="py-1 px-2">Parameter</th>
                          <th className="py-1 px-2">Value</th>
                          <th className="py-1 px-2">Unit</th>
                          <th className="py-1 px-2">Source / Methodology Basis</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {simulation.assumptions.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-1 px-2 font-medium text-slate-800">{item.parameter}</td>
                            <td className="py-1 px-2 font-mono text-emerald-700 font-bold">{item.value}</td>
                            <td className="py-1 px-2 text-slate-600">{item.unit}</td>
                            <td className="py-1 px-2 text-slate-500">{item.basis}</td>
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
