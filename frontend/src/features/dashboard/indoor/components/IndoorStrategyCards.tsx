import React from 'react';
import { Wind, Sliders } from 'lucide-react';
import { IndoorGuidancePlan } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface IndoorStrategyCardsProps {
  plan: IndoorGuidancePlan | null;
  ventMeta: {
    label: string;
    badgeClass: string;
    icon: React.ElementType;
    indicatorColor: string;
  };
}

export const IndoorStrategyCards: React.FC<IndoorStrategyCardsProps> = ({ plan, ventMeta }) => {
  const { t } = useI18n();
  return (
    <div role="status" aria-live="polite" className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Wind className="w-5 h-5 text-emerald-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                {t('indoor.ventTitle')}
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
            {plan?.ventilation_summary || t('indoor.ventFallback')}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
          <span>{t('indoor.outdoorPm25', { val: plan?.environmental_context?.pm25 ?? 42 })}</span>
          <span>{t('indoor.outdoorAqi', { val: plan?.environmental_context?.aqi ?? 110 })}</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                {t('indoor.filtrationTitle')}
              </h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              {t('indoor.personalizedRoutine')}
            </span>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed mt-2">
            {plan?.purifier_strategy_summary || t('indoor.filtrationFallback')}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
          <span>{t('indoor.scientificPrinciple')}</span>
        </div>
      </div>
    </div>
  );
};
