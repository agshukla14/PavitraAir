import React from 'react';
import { CheckCircle2, Circle, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { DailyActionItem } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

export interface ActionSlotSectionProps {
  slot: 'morning' | 'afternoon' | 'evening';
  slotMeta: {
    title: string;
    timeRange: string;
    focus: string;
    icon: React.ElementType;
    headerColor: string;
    bgColor: string;
    borderColor: string;
  };
  items: DailyActionItem[];
  onToggleItem: (item: DailyActionItem) => void;
  togglingItems: Record<number, boolean>;
  getCategoryMeta: (category: string) => {
    label: string;
    icon: React.ElementType;
    badgeClass: string;
  };
  getPriorityBadge: (priority: string) => React.ReactNode;
  expandedTimingReasons: Record<number, boolean>;
  toggleTimingReason: (id: number) => void;
}

export const ActionSlotSection: React.FC<ActionSlotSectionProps> = ({
  slotMeta,
  items,
  onToggleItem,
  togglingItems,
  getCategoryMeta,
  getPriorityBadge,
  expandedTimingReasons,
  toggleTimingReason,
}) => {
  const Icon = slotMeta.icon;
  const { t } = useI18n();

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${slotMeta.bgColor} ${slotMeta.headerColor}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-900 text-base">{slotMeta.title}</h3>
              <span className="text-xs text-slate-500 font-medium px-2 py-0.5 bg-slate-100 rounded-full">
                {slotMeta.timeRange}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{slotMeta.focus}</p>
          </div>
        </div>

        <div className="text-xs font-semibold text-slate-500">
          {t('planner.ofCompleted', { done: items.filter((i) => i.is_completed).length, total: items.length })}
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {items.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">
            {t('planner.noSlotActions')}
          </div>
        ) : (
          items.map((item) => {
            const catMeta = getCategoryMeta(item.category);
            const CatIcon = catMeta.icon;
            const isToggling = togglingItems[item.id];
            const isTimingExpanded = expandedTimingReasons[item.id];

            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 transition-colors ${
                  item.is_completed ? 'bg-emerald-50/20' : 'hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <button
                    onClick={() => onToggleItem(item)}
                    disabled={isToggling}
                    className="mt-0.5 rounded-lg text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer disabled:opacity-50 transition-transform active:scale-95"
                    aria-label={`Mark ${item.title} as ${item.is_completed ? 'pending' : 'completed'}`}
                  >
                    {item.is_completed ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 fill-emerald-100" />
                    ) : (
                      <Circle className="w-6 h-6 text-slate-300 hover:text-emerald-500" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      {getPriorityBadge(item.priority)}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${catMeta.badgeClass}`}
                      >
                        <CatIcon className="w-3 h-3" />
                        {catMeta.label}
                      </span>
                    </div>

                    <h4
                      className={`text-sm font-bold text-slate-900 transition-all ${
                        item.is_completed ? 'line-through text-slate-400' : ''
                      }`}
                    >
                      {item.title}
                    </h4>

                    <p
                      className={`text-xs text-slate-600 mt-1 leading-relaxed ${
                        item.is_completed ? 'text-slate-400' : ''
                      }`}
                    >
                      {item.description}
                    </p>

                    {item.action && (
                      <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs text-slate-700 font-medium flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-slate-900">{t('planner.stepPrefix')} </strong>
                          {item.action}
                        </span>
                      </div>
                    )}

                    {item.timing_reason && (
                      <div className="mt-2">
                        <button
                          onClick={() => toggleTimingReason(item.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors cursor-pointer"
                        >
                          <Clock className="w-3 h-3 text-emerald-600" />
                          <span>{t('planner.whyTiming')}</span>
                          {isTimingExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>

                        {isTimingExpanded && (
                          <div className="mt-1.5 p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-100 text-xs text-slate-600 leading-relaxed">
                            <span className="font-semibold text-emerald-900">{t('planner.timingReason')}: </span>
                            {item.timing_reason}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
