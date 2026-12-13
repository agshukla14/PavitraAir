import React from 'react';
import { RecommendationItem, Recommendation } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import {
  Sparkles,
  Bot,
  ShieldCheck,
  RotateCw,
  Clock,
  CheckCircle2,
  Compass,
  Bike,
  Home,
  Info,
  Activity,
  HeartHandshake,
} from 'lucide-react';

interface RecommendationsSectionProps {
  recommendations?: RecommendationItem[] | Recommendation[];
  generationSource?: 'gemini' | 'rule_based_fallback' | string;
  aiSummary?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  limitations?: string[];
}

type RenderableRecommendation = {
  id?: string;
  title: string;
  description: string;
  category?: string;
  priority?: string;
  type?: string;
  badge?: string;
  action?: string;
  reason?: string;
  personalization?: string;
  environmental_context?: string;
  expected_benefit?: string;
  time_period?: string;
  difficulty?: string;
};

export const RecommendationsSection: React.FC<RecommendationsSectionProps> = ({
  recommendations = [],
  generationSource = 'rule_based_fallback',
  aiSummary,
  onRefresh,
  isRefreshing = false,
  limitations,
}) => {
  const { t } = useI18n();
  // Category styling and icon resolver
  const getCategoryMeta = (category?: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('transport') || cat.includes('commute')) {
      return {
        label: t('recs.catTransport'),
        icon: Bike,
        color: 'text-sky-700 bg-sky-50 border-sky-200',
        border: 'border-l-sky-500',
      };
    }
    if (cat.includes('indoor')) {
      return {
        label: t('recs.catIndoor'),
        icon: Home,
        color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
        border: 'border-l-indigo-500',
      };
    }
    if (cat.includes('vulnerable') || cat.includes('child') || cat.includes('elderly')) {
      return {
        label: t('recs.catFamily'),
        icon: HeartHandshake,
        color: 'text-rose-700 bg-rose-50 border-rose-200',
        border: 'border-l-rose-500',
      };
    }
    if (cat.includes('outdoor')) {
      return {
        label: t('recs.catOutdoor'),
        icon: Activity,
        color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        border: 'border-l-emerald-500',
      };
    }
    return {
      label: t('recs.catLifestyle'),
      icon: Sparkles,
      color: 'text-teal-700 bg-teal-50 border-teal-200',
      border: 'border-l-teal-500',
    };
  };

  const getPriorityBadge = (priority?: string) => {
    switch (priority?.toLowerCase()) {
      case 'high':
        return {
          label: t('recs.prioHigh'),
          className: 'bg-rose-100 text-rose-800 border-rose-200',
        };
      case 'medium':
        return {
          label: t('recs.prioMedium'),
          className: 'bg-amber-100 text-amber-800 border-amber-200',
        };
      case 'low':
      default:
        return {
          label: t('recs.prioLow'),
          className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        };
    }
  };

  const isAi = generationSource === 'gemini';

  return (
    <div className="space-y-4">
      {/* Header and Source Badges */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-800">
              {t('recs.title')}
            </h3>
            {isAi ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-2xs">
                <Sparkles className="w-3 h-3 text-emerald-600 animate-pulse" />
                <span>{t('recs.aiBadge')}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs">
                <ShieldCheck className="w-3 h-3 text-slate-500" />
                <span>{t('recs.ruleBadge')}</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('recs.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs active:scale-95 transition-all cursor-pointer disabled:opacity-60"
              title={t('recs.refresh')}
            >
              <RotateCw
                className={`w-3.5 h-3.5 text-slate-600 ${
                  isRefreshing ? 'animate-spin' : ''
                }`}
              />
              <span>{isRefreshing ? t('recs.analyzing') : t('recs.refresh')}</span>
            </button>
          )}
        </div>
      </div>

      {/* AI / Engine Summary Callout */}
      {aiSummary && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/80 via-sky-50/50 to-white border border-emerald-200/80 shadow-2xs flex items-start gap-3">
          <div className="p-2 rounded-xl bg-emerald-600 text-white shrink-0 shadow-xs">
            {isAi ? <Bot className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
          </div>
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 block">
              {isAi ? t('recs.aiInsightTitle') : t('recs.ruleInsightTitle')}
            </span>
            <p className="text-xs text-slate-700 leading-relaxed font-medium">
              {aiSummary}
            </p>
          </div>
        </div>
      )}

      {/* Recommendations Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {(recommendations as RenderableRecommendation[]).map((item, idx) => {
          const categoryMeta = getCategoryMeta(item.category || item.type);
          const priorityMeta = getPriorityBadge(item.priority || item.badge);
          const CategoryIcon = categoryMeta.icon;

          return (
            <div
              key={item.id || `rec-${idx}`}
              className={`bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs hover:shadow-card transition-all flex flex-col justify-between border-l-4 ${categoryMeta.border}`}
            >
              <div className="space-y-3">
                {/* Meta Header */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-lg border ${categoryMeta.color}`}
                  >
                    <CategoryIcon className="w-3 h-3 shrink-0" />
                    <span>{categoryMeta.label}</span>
                  </span>

                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${priorityMeta.className}`}
                  >
                    {priorityMeta.label}
                  </span>
                </div>

                {/* Title & Description */}
                <div>
                  <h4 className="text-sm font-bold text-slate-900 leading-snug">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                    {item.description}
                  </p>
                </div>

                {/* Personalization Note ("Why this matches you") */}
                {item.personalization && (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-700 space-y-0.5">
                    <span className="font-bold text-slate-800 block">{t('recs.personalizationPrefix')}</span>
                    <p className="text-slate-600">{item.personalization}</p>
                  </div>
                )}

                {/* Environmental Context Badge */}
                {item.environmental_context && (
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium">
                    <Compass className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{item.environmental_context}</span>
                  </div>
                )}
              </div>

              {/* Action Item & Benefit Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                {item.action && (
                  <div className="flex items-start gap-1.5 text-[11px] font-medium text-slate-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="leading-tight">{item.action}</span>
                  </div>
                )}

                {item.expected_benefit && (
                  <div className="text-[10px] font-medium text-emerald-700 bg-emerald-50/80 px-2 py-1 rounded-lg">
                    <span className="font-semibold">{t('recs.benefitPrefix')}</span> {item.expected_benefit}
                  </div>
                )}

                {/* Pills for Time Period and Difficulty */}
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                  {item.time_period && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{item.time_period}</span>
                    </span>
                  )}
                  {item.difficulty && (
                    <span className="capitalize font-medium text-slate-500">
                      Level: {item.difficulty}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Data Transparency & Limitations Footer */}
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>
            {limitations && limitations.length > 0
              ? limitations[0]
              : 'Recommendations reflect US EPA AQI breakpoints & Open-Meteo atmospheric model estimates.'}
          </span>
        </div>
        <span className="text-[10px] text-slate-400 shrink-0">
          {t('recs.limitationsTitle')}
        </span>
      </div>
    </div>
  );
};
