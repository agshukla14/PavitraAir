import React from 'react';
import { Car, Bike, Bus, Train, Users, Zap, Footprints } from 'lucide-react';
import { ModeComparisonItem } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import { translateModeKey } from '@/i18n/helpers';

const MODE_ICONS: Record<string, React.ElementType> = {
  petrol_car: Car,
  diesel_car: Car,
  two_wheeler: Bike,
  carpool: Users,
  electric_vehicle: Zap,
  ev: Zap,
  diesel_bus: Bus,
  bus: Bus,
  metro_rail: Train,
  metro: Train,
  cycling: Bike,
  walking: Footprints,
};

interface ModalShiftMatrixProps {
  modeComparisons: ModeComparisonItem[];
  baselineDisplayName: string;
  baselineAnnualCo2: number;
}

export const ModalShiftMatrix: React.FC<ModalShiftMatrixProps> = ({
  modeComparisons,
  baselineDisplayName,
  baselineAnnualCo2,
}) => {
  const { t } = useI18n();
  return (
    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
      <div>
        <h2 className="text-sm font-bold text-slate-900 mb-1">
          {t('impact.matrixTitle')}
        </h2>
        <p className="text-xs text-slate-500 mb-3">
          {t('impact.matrixSub', { name: baselineDisplayName })}
        </p>

        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          {modeComparisons.map((mode) => {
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
                      <span className="truncate">{translateModeKey(mode.mode_key, t, mode.display_name)}</span>
                      {mode.is_user_baseline && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 text-amber-800 shrink-0">
                          {t('impact.current')}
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
                        {t('impact.savePct', {
                          pct: Math.round((mode.potential_annual_savings_kg / (baselineAnnualCo2 || 1)) * 100),
                        })}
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
    </div>
  );
};
