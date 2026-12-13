import React from 'react';
import {
  Gauge,
  Bot,
  CalendarCheck,
  Home,
  LineChart,
  Users,
  ArrowUpRight,
} from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface FeaturesSectionProps {
  onSelectFeature?: (featureId: string) => void;
}

export const FeaturesSection: React.FC<FeaturesSectionProps> = ({ onSelectFeature }) => {
  const { t } = useI18n();
  const features = [
    {
      id: 'smart-aqi',
      title: t('landing.f1Title'),
      description: t('landing.f1Desc'),
      icon: Gauge,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-100',
      badge: t('landing.f1Badge'),
    },
    {
      id: 'ai-assistant',
      title: t('landing.f2Title'),
      description: t('landing.f2Desc'),
      icon: Bot,
      color: 'text-sky-600',
      bgColor: 'bg-sky-50',
      borderColor: 'border-sky-100',
      badge: t('landing.f2Badge'),
    },
    {
      id: 'daily-planner',
      title: t('landing.f3Title'),
      description: t('landing.f3Desc'),
      icon: CalendarCheck,
      color: 'text-teal-600',
      bgColor: 'bg-teal-50',
      borderColor: 'border-teal-100',
      badge: t('landing.f3Badge'),
    },
    {
      id: 'indoor-coach',
      title: t('landing.f4Title'),
      description: t('landing.f4Desc'),
      icon: Home,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-100',
      badge: t('landing.f4Badge'),
    },
    {
      id: 'impact-tracker',
      title: t('landing.f5Title'),
      description: t('landing.f5Desc'),
      icon: LineChart,
      color: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-100',
      badge: t('landing.f5Badge'),
    },
    {
      id: 'community-challenges',
      title: t('landing.f6Title'),
      description: t('landing.f6Desc'),
      icon: Users,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-100',
      badge: t('landing.f6Badge'),
    },
  ];

  return (
    <section id="features" className="py-20 sm:py-24 bg-white border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-300">
            {t('landing.featuresBadge')}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {t('landing.featuresTitle')}
          </h2>
          <p className="text-base sm:text-lg text-slate-600">
            {t('landing.featuresSub')}
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <button
                key={feature.id}
                type="button"
                onClick={() => onSelectFeature?.(feature.id)}
                className="text-left bg-[#F8FAFC] rounded-2xl p-7 border border-slate-200/80 hover:border-emerald-300 hover:shadow-card transition-all duration-200 flex flex-col justify-between group cursor-pointer focus-visible:outline-emerald-600 w-full"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center ${feature.bgColor} ${feature.borderColor} border`}
                    >
                      <Icon className={`w-6 h-6 ${feature.color}`} />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full">
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mb-2.5 group-hover:text-emerald-700 transition-colors">
                    {idx + 1}. {feature.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>

                <div className="pt-5 mt-6 border-t border-slate-200/60 flex items-center justify-between text-xs font-semibold text-slate-600 group-hover:text-emerald-700 transition-colors">
                  <span>{t('landing.openModule')}</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
