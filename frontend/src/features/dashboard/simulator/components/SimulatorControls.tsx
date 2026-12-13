import React from 'react';
import { Sliders, RotateCw, Clock } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

export interface SimulatorControlsProps {
  baselineMode: string;
  setBaselineMode: (mode: string) => void;
  targetMode: string;
  setTargetMode: (mode: string) => void;
  oneWayKm: number;
  setOneWayKm: (km: number) => void;
  workingDays: number;
  setWorkingDays: (days: number) => void;
  wfhDays: number;
  setWfhDays: (days: number) => void;
  peakAvoidance: boolean;
  setPeakAvoidance: (avoid: boolean) => void;
  runningSimulation: boolean;
  onExecuteSimulation: () => void;
  onClearPreset: () => void;
}

export const SimulatorControls: React.FC<SimulatorControlsProps> = ({
  baselineMode,
  setBaselineMode,
  targetMode,
  setTargetMode,
  oneWayKm,
  setOneWayKm,
  workingDays,
  setWorkingDays,
  wfhDays,
  setWfhDays,
  peakAvoidance,
  setPeakAvoidance,
  runningSimulation,
  onExecuteSimulation,
  onClearPreset,
}) => {
  const { t } = useI18n();
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-600" />
            {t('simulator.customParams')}
          </h2>
          <p className="text-xs text-slate-500">
            {t('simulator.customParamsDesc')}
          </p>
        </div>
        <button
          onClick={onExecuteSimulation}
          disabled={runningSimulation}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm cursor-pointer disabled:opacity-60"
        >
          <RotateCw className={`w-3.5 h-3.5 ${runningSimulation ? 'animate-spin' : ''}`} />
          <span>{runningSimulation ? t('simulator.calculating') : t('simulator.recalculate')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="space-y-1.5">
          <label htmlFor="sim-baseline-mode" className="text-xs font-semibold text-slate-700 block">
            {t('simulator.baselineLabel')}
          </label>
          <select
            id="sim-baseline-mode"
            value={baselineMode}
            onChange={(e) => {
              onClearPreset();
              setBaselineMode(e.target.value);
            }}
            className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
          >
            <option value="petrol_car">{t('mode.petrol_car')} (170 g/km • ₹7.14/km)</option>
            <option value="diesel_car">{t('mode.diesel_car')} (171 g/km • ₹5.29/km)</option>
            <option value="two_wheeler">{t('mode.two_wheeler')} (55 g/km • ₹2.22/km)</option>
            <option value="carpool">{t('mode.carpool')} (85 g/km • ₹3.57/km)</option>
          </select>
          <span className="text-[10px] text-slate-400">{t('simulator.baselineHelp')}</span>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="sim-target-mode" className="text-xs font-semibold text-slate-700 block">
            {t('simulator.targetLabel')}
          </label>
          <select
            id="sim-target-mode"
            value={targetMode}
            onChange={(e) => {
              onClearPreset();
              setTargetMode(e.target.value);
            }}
            className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
          >
            <option value="metro_rail">{t('mode.metro_rail')} (15 g/km • ₹2.50/km)</option>
            <option value="electric_vehicle">{t('mode.electric_vehicle')} (45 g/km • ₹1.12/km)</option>
            <option value="diesel_bus">{t('mode.diesel_bus')} (35 g/km • ₹1.20/km)</option>
            <option value="carpool">{t('mode.carpool')} (85 g/km • ₹3.57/km)</option>
            <option value="cycling">{t('mode.cycling')} (0 g/km • ₹0.00/km)</option>
            <option value="walking">{t('mode.walking')} (0 g/km • ₹0.00/km)</option>
            <option value="two_wheeler">{t('mode.two_wheeler')} (55 g/km • ₹2.22/km)</option>
            <option value="petrol_car">{t('mode.petrol_car')} (170 g/km • ₹7.14/km)</option>
          </select>
          <span className="text-[10px] text-slate-400">{t('simulator.targetHelp')}</span>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs font-semibold text-slate-700">
            <label htmlFor="sim-distance">{t('simulator.distanceLabel')}</label>
            <span className="text-emerald-700 font-bold">{oneWayKm} km</span>
          </div>
          <input
            id="sim-distance"
            type="range"
            min="1"
            max="60"
            value={oneWayKm}
            onChange={(e) => {
              onClearPreset();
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

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs font-semibold text-slate-700">
            <label htmlFor="sim-working-days">{t('simulator.workingDaysLabel')}</label>
            <span className="text-slate-900 font-bold">{t('simulator.days', { count: workingDays })}</span>
          </div>
          <input
            id="sim-working-days"
            type="range"
            min="1"
            max="7"
            value={workingDays}
            onChange={(e) => {
              onClearPreset();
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

        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs font-semibold text-slate-700">
            <label htmlFor="sim-wfh-days">{t('simulator.wfhDaysLabel')}</label>
            <span className="text-emerald-700 font-bold">{wfhDays === 0 ? t('simulator.wfhNone') : t('simulator.wfhCount', { count: wfhDays })}</span>
          </div>
          <input
            id="sim-wfh-days"
            type="range"
            min="0"
            max={workingDays}
            value={wfhDays}
            onChange={(e) => {
              onClearPreset();
              setWfhDays(Number(e.target.value));
            }}
            className="w-full accent-emerald-600 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>0</span>
            <span>{Math.round(workingDays / 2)}</span>
            <span>{workingDays}</span>
          </div>
        </div>

        <div className="space-y-1.5 flex flex-col justify-center">
          <div className="text-xs font-semibold text-slate-700 block">
            {t('simulator.peakLabel')}
          </div>
          <label htmlFor="sim-peak-avoidance" className="inline-flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer text-xs font-semibold text-slate-800">
            <input
              id="sim-peak-avoidance"
              type="checkbox"
              checked={peakAvoidance}
              onChange={(e) => {
                onClearPreset();
                setPeakAvoidance(e.target.checked);
              }}
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
            />
            {t('simulator.peakHelp')}
          </label>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-400" />
          <span>
            {oneWayKm * 2 * Math.max(0, workingDays - wfhDays)} km/wk vs.{' '}
            <strong className="text-slate-800">{workingDays * 2 * oneWayKm} km/wk</strong>
          </span>
        </div>
        <button
          onClick={onExecuteSimulation}
          className="text-xs font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
        >
          {t('simulator.applyChanges')} →
        </button>
      </div>
    </div>
  );
};
