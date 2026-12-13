import React from 'react';
import { ArrowLeft, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface OnboardingFooterProps {
  step: number;
  isSubmitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

export const OnboardingFooter: React.FC<OnboardingFooterProps> = ({
  step,
  isSubmitting,
  onBack,
  onNext,
  onSubmit,
}) => {
  const { t } = useI18n();

  return (
    <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between">
      {step > 1 ? (
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {t('common.back')}
        </button>
      ) : (
        <div />
      )}

      {step < 5 ? (
        <button
          type="button"
          onClick={onNext}
          className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
        >
          {t('onboarding.continue')} <ArrowRight className="w-3.5 h-3.5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-xs flex items-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> {t('onboarding.savingProfile')}
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-emerald-200" /> {t('onboarding.completeLaunch')}
            </>
          )}
        </button>
      )}
    </div>
  );
};
