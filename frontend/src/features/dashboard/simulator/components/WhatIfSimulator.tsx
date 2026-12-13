import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  SimulatorDefaultsResponse,
  SimulatorRunResponse,
  SimulatorScenarioRequest,
  ScenarioPreset,
  LocationItem,
  AirQualityData,
  WeatherData,
} from '@/shared/types';
import { api } from '@/api';
import { useI18n } from '@/context/I18nContext';
import { RotateCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SimulatorHeader } from './SimulatorHeader';
import { SimulatorControls } from './SimulatorControls';
import { SimulatorKpiCards } from './SimulatorKpiCards';
import { SimulatorComparisonChart } from './SimulatorComparisonChart';
import { SimulatorRoadmapCard } from './SimulatorRoadmapCard';
import { SimulatorAssumptions } from './SimulatorAssumptions';

interface WhatIfSimulatorProps {
  location?: LocationItem;
  airQuality?: AirQualityData | null;
  weather?: WeatherData | null;
}

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({ location, airQuality }) => {
  const [defaults, setDefaults] = useState<SimulatorDefaultsResponse | null>(null);
  const [simulation, setSimulation] = useState<SimulatorRunResponse | null>(null);
  const [loadingDefaults, setLoadingDefaults] = useState<boolean>(true);
  const [runningSimulation, setRunningSimulation] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const [baselineMode, setBaselineMode] = useState<string>('petrol_car');
  const [targetMode, setTargetMode] = useState<string>('metro_rail');
  const [oneWayKm, setOneWayKm] = useState<number>(12);
  const [workingDays, setWorkingDays] = useState<number>(5);
  const [wfhDays, setWfhDays] = useState<number>(0);
  const [peakAvoidance, setPeakAvoidance] = useState<boolean>(false);
  const [showAssumptions, setShowAssumptions] = useState<boolean>(false);
  const { t } = useI18n();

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
    } catch (err: unknown) {
      console.error('Failed to load simulator defaults:', err);
      const msg = err instanceof Error ? err.message : 'Failed to initialize simulator.';
      setError(msg);
    } finally {
      setLoadingDefaults(false);
    }
  }, [location?.name, location?.latitude, location?.longitude]);

  useEffect(() => {
    fetchDefaults();
  }, [fetchDefaults]);

  const executeSimulation = useCallback(
    async (overrideParams?: Partial<SimulatorScenarioRequest>) => {
      setRunningSimulation(true);
      setError(null);

      const payload: SimulatorScenarioRequest = {
        baseline_mode: baselineMode,
        target_mode: targetMode,
        one_way_distance_km: Number(oneWayKm),
        working_days_per_week: Number(workingDays),
        wfh_days_per_week: Number(wfhDays),
        peak_traffic_avoidance: Boolean(peakAvoidance),
        location_name: location?.name,
        latitude: location?.latitude,
        longitude: location?.longitude,
        ...overrideParams,
      };

      try {
        const res = await api.runSimulation(payload);
        if (res && res.data) {
          setSimulation(res.data);
        }
      } catch (err: unknown) {
        console.error('Simulation error:', err);
        const msg = err instanceof Error ? err.message : 'Failed to run scenario simulation.';
        setError(msg);
      } finally {
        setRunningSimulation(false);
      }
    },
    [
      baselineMode,
      targetMode,
      oneWayKm,
      workingDays,
      wfhDays,
      peakAvoidance,
      location?.name,
      location?.latitude,
      location?.longitude,
    ]
  );

  const handleApplyPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id);
    setTargetMode(preset.target_mode);
    setWfhDays(preset.wfh_days_per_week);
    setPeakAvoidance(preset.peak_traffic_avoidance);

    executeSimulation({
      target_mode: preset.target_mode,
      wfh_days_per_week: preset.wfh_days_per_week,
      peak_traffic_avoidance: preset.peak_traffic_avoidance,
    });
  };

  const chartData = useMemo(() => {
    if (!simulation) return [];
    return [
      {
        category: t('simulator.weeklyTravel'),
        Baseline: Math.round(simulation.baseline_weekly_km),
        Simulated: Math.round(simulation.simulated_weekly_km),
      },
      {
        category: t('simulator.monthlyCo2'),
        Baseline: Math.round(simulation.carbon.baseline_monthly_co2_kg),
        Simulated: Math.round(simulation.carbon.simulated_monthly_co2_kg),
      },
      {
        category: t('simulator.monthlyCost'),
        Baseline: Math.round(simulation.cost.baseline_monthly_cost_inr),
        Simulated: Math.round(simulation.cost.simulated_monthly_cost_inr),
      },
    ];
  }, [simulation, t]);

  const exposureStyles = useMemo(() => {
    const badge = simulation?.exposure?.exposure_badge?.toLowerCase() || '';
    if (badge.includes('maximum') || badge.includes('high')) {
      return {
        cardBg: 'bg-emerald-50/50 border-emerald-200',
        badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        iconColor: 'text-emerald-600',
      };
    }
    if (badge.includes('moderate') || badge.includes('improved')) {
      return {
        cardBg: 'bg-teal-50/50 border-teal-200',
        badgeBg: 'bg-teal-100 text-teal-800 border-teal-300',
        iconColor: 'text-teal-600',
      };
    }
    return {
      cardBg: 'bg-amber-50/50 border-amber-200',
      badgeBg: 'bg-amber-100 text-amber-800 border-amber-300',
      iconColor: 'text-amber-600',
    };
  }, [simulation?.exposure?.exposure_badge]);

  const ExposureIcon = exposureStyles.iconColor.includes('amber') ? ShieldAlert : ShieldCheck;

  return (
    <div className="space-y-6">
      <SimulatorHeader
        location={location}
        airQuality={airQuality}
        loadingDefaults={loadingDefaults}
        runningSimulation={runningSimulation}
        onReset={() => {
          setActivePresetId(null);
          fetchDefaults();
        }}
        error={error}
        onDismissError={() => setError(null)}
        presets={defaults?.presets}
        activePresetId={activePresetId}
        onApplyPreset={handleApplyPreset}
      />

      <SimulatorControls
        baselineMode={baselineMode}
        setBaselineMode={setBaselineMode}
        targetMode={targetMode}
        setTargetMode={setTargetMode}
        oneWayKm={oneWayKm}
        setOneWayKm={setOneWayKm}
        workingDays={workingDays}
        setWorkingDays={setWorkingDays}
        wfhDays={wfhDays}
        setWfhDays={setWfhDays}
        peakAvoidance={peakAvoidance}
        setPeakAvoidance={setPeakAvoidance}
        runningSimulation={runningSimulation}
        onExecuteSimulation={() => executeSimulation()}
        onClearPreset={() => setActivePresetId(null)}
      />

      {loadingDefaults && !simulation ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <RotateCw className="w-8 h-8 animate-spin text-emerald-600" />
          <span className="text-xs font-medium text-slate-500">
            {t('simulator.loading')}
          </span>
        </div>
      ) : simulation ? (
        <>
          <SimulatorKpiCards
            simulation={simulation}
            exposureStyles={exposureStyles}
            ExposureIcon={ExposureIcon}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <SimulatorComparisonChart
              chartData={chartData}
              baselineDisplayName={simulation.baseline_display_name}
              targetDisplayName={simulation.target_display_name}
            />

            <SimulatorRoadmapCard simulation={simulation} />
          </div>

          <SimulatorAssumptions
            methodologyNotes={simulation.methodology_notes}
            assumptions={simulation.assumptions}
            showAssumptions={showAssumptions}
            onToggleAssumptions={() => setShowAssumptions(!showAssumptions)}
          />
        </>
      ) : null}
    </div>
  );
};
