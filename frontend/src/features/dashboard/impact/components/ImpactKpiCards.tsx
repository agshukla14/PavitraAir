import React from 'react';
import { Car, TrendingDown, Trees, Leaf } from 'lucide-react';
import { ImpactSummaryResponse } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import { translateModeKey } from '@/i18n/helpers';

interface ImpactKpiCardsProps {
  data: ImpactSummaryResponse;
  maxPotentialSavings: number;
}

export const ImpactKpiCards: React.FC<ImpactKpiCardsProps> = ({ data, maxPotentialSavings }) => {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
          <span>{t('impact.baselineCommute')}</span>
          <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
            <Car className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-slate-900 tracking-tight">
            {(data.baseline?.weekly_co2_kg ?? 0).toFixed(1)}
          </span>
          <span className="text-xs text-slate-500 font-medium">{t('impact.kgWeek')}</span>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span className="font-semibold text-slate-700 truncate max-w-[130px]">
            {translateModeKey(data.baseline?.baseline_mode, t, data.baseline?.baseline_display_name || t('impact.baselineCommute'))}
          </span>
          <span>{t('impact.kgYear', { val: (data.baseline?.annual_co2_kg ?? 0).toFixed(0) })}</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-emerald-200/80 p-5 shadow-sm hover:shadow-md transition-shadow bg-gradient-to-br from-white to-emerald-50/30">
        <div className="flex items-center justify-between text-emerald-700 text-xs font-medium mb-2">
          <span>{t('impact.loggedSavings')}</span>
          <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
            <TrendingDown className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-emerald-700 tracking-tight">
            {(data.total_co2_saved_kg ?? 0).toFixed(1)}
          </span>
          <span className="text-xs text-emerald-600 font-medium">{t('impact.kgSaved')}</span>
        </div>
        <div className="mt-3 pt-3 border-t border-emerald-100/80 flex items-center justify-between text-[11px] text-slate-600">
          <span>{t('impact.kmRecorded', { val: (data.total_distance_km ?? 0).toFixed(1) })}</span>
          <span className="font-semibold text-emerald-700">
            {data.total_actions_logged ?? 0} {(data.total_actions_logged ?? 0) === 1 ? t('impact.action') : t('impact.actions')}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
          <span>{t('impact.seedlingBenchmark')}</span>
          <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
            <Trees className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-slate-900 tracking-tight">
            {(data.tree_seedlings_equivalent ?? 0).toFixed(1)}
          </span>
          <span className="text-xs text-slate-500 font-medium">{t('impact.seedlings')}</span>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-tight">
          {t('impact.seedlingSub')}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
          <span>{t('impact.maxPotential')}</span>
          <span className="p-1.5 rounded-lg bg-teal-100 text-teal-700">
            <Leaf className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold text-teal-700 tracking-tight">
            {maxPotentialSavings.toFixed(0)}
          </span>
          <span className="text-xs text-slate-500 font-medium">{t('simulator.kgYr')}</span>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
          <span>{t('impact.maxPotentialSub')}</span>
          <span className="text-teal-600 font-semibold">{t('impact.possible')}</span>
        </div>
      </div>
    </div>
  );
};
