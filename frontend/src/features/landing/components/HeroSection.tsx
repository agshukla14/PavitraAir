import React from 'react';
import { LiveAqiPreview } from './LiveAqiPreview';
import { ArrowRight, Sparkles, Shield, Leaf, Wind } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface HeroSectionProps {
  onGetStarted: () => void;
  onExploreFeatures: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onGetStarted,
  onExploreFeatures,
}) => {
  const { t } = useI18n();

  return (
    <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
      {/* Background Soft Gradients */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full pointer-events-none -z-10">
        <div className="absolute top-10 left-1/4 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl" />
        <div className="absolute top-20 right-1/4 w-96 h-96 bg-sky-400/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Headline and CTAs */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold shadow-2xs">
              <span className="flex h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
              <span>{t('landing.badge')}</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
              {t('landing.heroTitle1')}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600">
                {t('landing.heroTitle2')}
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
              {t('landing.heroSub')}
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <button
                onClick={onGetStarted}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-emerald-700 text-white font-semibold text-base shadow-sm hover:bg-emerald-800 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>{t('landing.getStartedFree')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={onExploreFeatures}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-white text-slate-700 font-semibold text-base border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-2xs transition-all cursor-pointer"
              >
                <span>{t('landing.exploreFeatures')}</span>
              </button>
            </div>

            {/* Value Highlights */}
            <div className="pt-6 border-t border-slate-200/60 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-500 font-medium">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" />
                <span>{t('landing.hl1')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-600" />
                <span>{t('landing.hl2')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Wind className="w-4 h-4 text-sky-500" />
                <span>{t('landing.hl3')}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Environmental Visual & Live Preview */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
            {/* Background Graphic Rings */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-80 h-80 rounded-full border border-emerald-200/60 -z-10 animate-spin" style={{ animationDuration: '60s' }} />
              <div className="w-[26rem] h-[26rem] rounded-full border border-dashed border-sky-200/60 -z-10" />
            </div>

            {/* Live Preview Component */}
            <LiveAqiPreview />

            {/* Floating Mini Badge Card */}
            <div className="mt-4 p-3 rounded-xl bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm flex items-center gap-3 text-xs max-w-sm">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="font-semibold text-slate-800 block">{t('landing.aiCardTitle')}</span>
                <span className="text-slate-500 text-[11px]">{t('landing.aiCardSub')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
