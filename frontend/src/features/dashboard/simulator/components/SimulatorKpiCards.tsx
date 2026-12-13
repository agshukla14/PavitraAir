import React from 'react';
import { TrendingDown, IndianRupee } from 'lucide-react';
import { SimulatorRunResponse } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface SimulatorKpiCardsProps {
  simulation: SimulatorRunResponse;
  exposureStyles: {
    cardBg: string;
    badgeBg: string;
    iconColor: string;
  };
  ExposureIcon: React.ElementType;
}

export const SimulatorKpiCards: React.FC<SimulatorKpiCardsProps> = ({
  simulation,
  exposureStyles,
  ExposureIcon,
}) => {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-white to-emerald-50/20">
        <div className="flex items-center justify-between text-emerald-700 text-xs font-medium mb-2">
          <span>{t('simulator.annualCarbon')}</span>
          <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
            <TrendingDown className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-emerald-700 tracking-tight">
            {(simulation.carbon?.annual_co2_saved_kg ?? 0).toFixed(1)}
          </span>
          <span className="text-xs text-emerald-600 font-medium">{t('simulator.kgYr')}</span>
        </div>
        <div className="mt-3 pt-3 border-t border-emerald-100 flex items-center justify-between text-xs text-slate-600">
          <span className="font-semibold text-emerald-700">
            {t('simulator.reduction', { pct: (simulation.carbon?.percentage_co2_reduction ?? 0).toFixed(1) })}
          </span>
          <span className="text-[11px] text-slate-500">
            {t('simulator.seedlings', { count: simulation.carbon?.tree_seedlings_equivalent ?? 0 })}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-white to-teal-50/20">
        <div className="flex items-center justify-between text-teal-700 text-xs font-medium mb-2">
          <span>{t('simulator.annualCost')}</span>
          <span className="p-1.5 rounded-lg bg-teal-100 text-teal-700">
            <IndianRupee className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-teal-700 tracking-tight">
            ₹{Math.max(0, simulation.cost?.annual_cost_savings_inr ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </span>
          <span className="text-xs text-teal-600 font-medium">{t('simulator.perYear')}</span>
        </div>
        <div className="mt-3 pt-3 border-t border-teal-100 flex items-center justify-between text-xs text-slate-600">
          <span className="font-semibold text-teal-700">
            {t('simulator.saveMo', { amt: Math.max(0, simulation.cost?.monthly_cost_savings_inr ?? 0).toFixed(0) })}
          </span>
          <span className="text-[11px] text-slate-500">
            {t('simulator.costReduction', { pct: (simulation.cost?.percentage_cost_reduction ?? 0).toFixed(0) })}
          </span>
        </div>
      </div>

      <div className={`rounded-2xl border p-5 shadow-sm transition-all ${exposureStyles.cardBg}`}>
        <div className="flex items-center justify-between text-xs font-medium mb-2">
          <span className="font-bold text-slate-800">{t('simulator.exposureImpact')}</span>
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
  );
};
