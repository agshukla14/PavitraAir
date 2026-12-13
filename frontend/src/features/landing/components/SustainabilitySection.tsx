import React from 'react';
import { Leaf, Bike, Flame, TreePine, Zap } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

export const SustainabilitySection: React.FC = () => {
  const { t } = useI18n();
  const pillars = [
    {
      title: t('landing.p1Title'),
      description: t('landing.p1Desc'),
      icon: Bike,
    },
    {
      title: t('landing.p2Title'),
      description: t('landing.p2Desc'),
      icon: Flame,
    },
    {
      title: t('landing.p3Title'),
      description: t('landing.p3Desc'),
      icon: TreePine,
    },
    {
      title: t('landing.p4Title'),
      description: t('landing.p4Desc'),
      icon: Zap,
    },
  ];

  return (
    <section id="about" className="py-20 sm:py-24 bg-gradient-to-b from-white to-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            <Leaf className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t('landing.sustBadge')}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {t('landing.sustTitle')}
          </h2>
          <p className="text-base sm:text-lg text-slate-600">
            {t('landing.sustSub')}
          </p>
        </div>

        {/* Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-card transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">
                  {pillar.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Communities Banner */}
        <div className="mt-14 p-8 rounded-3xl bg-emerald-50 border border-emerald-200/80 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-lg font-bold text-emerald-950">
              {t('landing.commBannerTitle')}
            </h3>
            <p className="text-xs sm:text-sm text-emerald-800 max-w-2xl">
              {t('landing.commBannerDesc')}
            </p>
          </div>

          <div className="flex -space-x-2 shrink-0">
            {['FA', 'CS', 'WP', 'EL', 'CC'].map((initials) => (
              <div
                key={initials}
                className="w-10 h-10 rounded-full bg-emerald-700 border-2 border-white text-white font-bold text-xs flex items-center justify-center shadow-xs"
                title="Community groups"
              >
                {initials}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
