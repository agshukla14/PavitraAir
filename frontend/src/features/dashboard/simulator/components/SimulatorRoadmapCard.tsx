import React from 'react';
import { Sparkles, Check } from 'lucide-react';
import { SimulatorRunResponse } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface SimulatorRoadmapCardProps {
  simulation: SimulatorRunResponse;
}

export const SimulatorRoadmapCard: React.FC<SimulatorRoadmapCardProps> = ({ simulation }) => {
  const { t } = useI18n();
  return (
    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            {t('simulator.roadmapTitle')}
          </h3>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {simulation.generation_source === 'gemini' ? t('simulator.geminiAdvisory') : t('simulator.cleanAirGuidance')}
          </span>
        </div>
        <p className="text-xs text-slate-500 mb-3">
          {t('simulator.roadmapSub')}
        </p>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
          {simulation.transition_advice}
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex items-start gap-2 text-xs text-slate-600">
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>{t('simulator.healthDefense')}</strong> {simulation.exposure.health_recommendation}
            </span>
          </div>
          <div className="flex items-start gap-2 text-xs text-slate-600">
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>{t('simulator.costBasis')}</strong> {simulation.cost.cost_disclaimer}
            </span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500">
        {t('simulator.inhalationFactor', { val: simulation.exposure.inhalation_factor_comparison })}
      </div>
    </div>
  );
};
