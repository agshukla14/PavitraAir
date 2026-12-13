import React from 'react';
import { Sunrise, Sun, Moon, Sparkles } from 'lucide-react';
import { DailyActionPlan } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface PlannerProgressProps {
  plan: DailyActionPlan | null;
  activeSlotFilter: 'all' | 'morning' | 'afternoon' | 'evening';
  setActiveSlotFilter: (slot: 'all' | 'morning' | 'afternoon' | 'evening') => void;
  morningCount: number;
  afternoonCount: number;
  eveningCount: number;
}

export const PlannerProgress: React.FC<PlannerProgressProps> = ({
  plan,
  activeSlotFilter,
  setActiveSlotFilter,
  morningCount,
  afternoonCount,
  eveningCount,
}) => {
  const { t } = useI18n();
  const completion = Math.round(plan?.completion_percentage ?? 0);

  return (
    <>
      <div role="status" aria-live="polite" className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              {t('planner.progress')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('planner.actionsCompleted', { done: plan?.completed_items ?? 0, total: plan?.total_items ?? 0 })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-slate-900">{completion}%</span>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {completion === 100 ? t('planner.allCompleted') : completion >= 50 ? t('planner.onTrack') : t('planner.justStarted')}
            </span>
          </div>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${plan?.completion_percentage ?? 0}%` }}
          />
        </div>

        {plan?.summary && (
          <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs md:text-sm text-slate-700 leading-relaxed flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-900">{t('planner.todayFocus')} </span>
              {plan.summary}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveSlotFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            activeSlotFilter === 'all'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          {t('planner.allSlots', { count: plan?.total_items || 6 })}
        </button>
        <button
          onClick={() => setActiveSlotFilter('morning')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSlotFilter === 'morning'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Sunrise className="w-3.5 h-3.5" />
          {t('planner.morningShort', { count: morningCount })}
        </button>
        <button
          onClick={() => setActiveSlotFilter('afternoon')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSlotFilter === 'afternoon'
              ? 'bg-orange-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Sun className="w-3.5 h-3.5" />
          {t('planner.afternoonShort', { count: afternoonCount })}
        </button>
        <button
          onClick={() => setActiveSlotFilter('evening')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeSlotFilter === 'evening'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Moon className="w-3.5 h-3.5" />
          {t('planner.eveningShort', { count: eveningCount })}
        </button>
      </div>
    </>
  );
};
