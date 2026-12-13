import React from 'react';
import { Sliders, Sparkles, RotateCw, AlertCircle } from 'lucide-react';
import { ScenarioPreset, LocationItem, AirQualityData } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import { translateAqiCategory } from '@/i18n/helpers';

interface SimulatorHeaderProps {
  location?: LocationItem;
  airQuality?: AirQualityData | null;
  loadingDefaults: boolean;
  runningSimulation: boolean;
  onReset: () => void;
  error: string | null;
  onDismissError: () => void;
  presets?: ScenarioPreset[];
  activePresetId: string | null;
  onApplyPreset: (preset: ScenarioPreset) => void;
}

export const SimulatorHeader: React.FC<SimulatorHeaderProps> = ({
  location,
  airQuality,
  loadingDefaults,
  runningSimulation,
  onReset,
  error,
  onDismissError,
  presets,
  activePresetId,
  onApplyPreset,
}) => {
  const { t } = useI18n();
  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
            <Sliders className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                {t('simulator.title')}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Sparkles className="w-3 h-3 text-emerald-600" />
                {t('simulator.badge')}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {t('simulator.desc')}
            </p>
            {location && (
              <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>{t('simulator.locationLabel', { name: location.display_name || location.name })}</span>
                {airQuality && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                    US AQI {airQuality.aqi} • {translateAqiCategory(airQuality.category, t)}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={onReset}
            disabled={loadingDefaults || runningSimulation}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-60 bg-slate-100"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{t('simulator.resetDefaults')}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" aria-live="assertive" className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">{t('simulator.notice')} </span>
            {error}
          </div>
          <button
            onClick={onDismissError}
            className="text-amber-700 hover:text-amber-900 font-semibold text-xs ml-2 cursor-pointer"
          >
            {t('simulator.dismiss')}
          </button>
        </div>
      )}

      {presets && presets.length > 0 && (
        <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t('simulator.quickPresets')}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => onApplyPreset(preset)}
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
    </>
  );
};
