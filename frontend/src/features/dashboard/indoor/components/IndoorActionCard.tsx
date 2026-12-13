import React from 'react';
import { CheckCircle2, Circle, Check, Info, ChevronDown, ChevronUp, Utensils, Bed, Users, Sparkles } from 'lucide-react';
import { IndoorActionItem, IndoorZone } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface IndoorActionCardProps {
  item: IndoorActionItem;
  isToggling: boolean;
  isRationaleExpanded: boolean;
  onToggleItem: (item: IndoorActionItem) => void;
  onToggleRationale: (itemId: number) => void;
}

export const IndoorActionCard: React.FC<IndoorActionCardProps> = ({
  item,
  isToggling,
  isRationaleExpanded,
  onToggleItem,
  onToggleRationale,
}) => {
  const { t } = useI18n();
  const getZoneMeta = (zone?: IndoorZone | string) => {
    switch (zone) {
      case 'kitchen':
        return {
          label: t('indoor.kitchen'),
          icon: Utensils,
          color: 'text-amber-600',
          bgColor: 'bg-amber-50',
          borderColor: 'border-amber-200',
        };
      case 'bedroom':
        return {
          label: t('indoor.bedroom'),
          icon: Bed,
          color: 'text-indigo-600',
          bgColor: 'bg-indigo-50',
          borderColor: 'border-indigo-200',
        };
      case 'living_area':
      case 'living_room':
        return {
          label: t('indoor.living'),
          icon: Users,
          color: 'text-blue-600',
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200',
        };
      case 'cleaning':
        return {
          label: t('indoor.cleaning'),
          icon: Sparkles,
          color: 'text-emerald-600',
          bgColor: 'bg-emerald-50',
          borderColor: 'border-emerald-200',
        };
      default:
        return {
          label: t('indoor.living'),
          icon: Users,
          color: 'text-blue-600',
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200',
        };
    }
  };

  const getPriorityBadge = (priority?: string) => {
    switch ((priority || 'medium').toLowerCase()) {
      case 'high':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            {t('indoor.prioHigh')}
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {t('indoor.prioLow')}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            {t('indoor.prioMed')}
          </span>
        );
    }
  };

  const zoneMeta = getZoneMeta(item.zone);
  const ZoneIcon = zoneMeta.icon;

  return (
    <div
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
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${zoneMeta.bgColor} ${zoneMeta.color} ${zoneMeta.borderColor}`}
            >
              <ZoneIcon className="w-3 h-3" />
              {zoneMeta.label}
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
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-900">{t('indoor.recommendedAction')} </strong>
                {item.action}
              </span>
            </div>
          )}

          {item.rationale && (
            <div className="mt-2">
              <button
                onClick={() => onToggleRationale(item.id)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800 transition-colors cursor-pointer"
              >
                <Info className="w-3 h-3 text-emerald-600" />
                <span>{t('indoor.whyImportant')}</span>
                {isRationaleExpanded ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>

              {isRationaleExpanded && (
                <div className="mt-1.5 p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-100 text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-emerald-900">{t('recs.whyTitle')}: </span>
                  {item.rationale}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
