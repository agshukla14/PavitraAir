import React from 'react';
import { Logo } from '@/shared/components/Logo';
import { CheckCircle2, User, Users, Briefcase, Leaf } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface OnboardingHeaderProps {
  step: number;
  setStep: (step: number) => void;
}

const STEPS_META = [
  { num: 1, labelKey: 'onboarding.step1', icon: User },
  { num: 2, labelKey: 'onboarding.step2', icon: Users },
  { num: 3, labelKey: 'onboarding.step3', icon: Briefcase },
  { num: 4, labelKey: 'onboarding.step4', icon: Leaf },
  { num: 5, labelKey: 'onboarding.step5', icon: CheckCircle2 },
];

export const OnboardingHeader: React.FC<OnboardingHeaderProps> = ({ step, setStep }) => {
  const { t } = useI18n();

  return (
    <div className="max-w-2xl mx-auto w-full text-center mb-6">
      <div className="inline-block mb-3">
        <Logo size="md" showTagline={true} />
      </div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
        {t('onboarding.title')}
      </h1>
      <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
        {t('onboarding.subtitle')}
      </p>

      {/* Progress Stepper Bar */}
      <div className="mt-6 flex items-center justify-between relative max-w-md mx-auto px-4">
        <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-slate-200 -z-0" />
        <div
          className="absolute left-6 top-1/2 -translate-y-1/2 h-1 bg-emerald-600 transition-all duration-300 -z-0"
          style={{ width: `${((step - 1) / 4) * 85}%` }}
        />

        {STEPS_META.map((s) => {
          const Icon = s.icon;
          const isDone = step > s.num;
          const isCurrent = step === s.num;
          return (
            <div key={s.num} className="flex flex-col items-center relative z-10">
              <button
                type="button"
                onClick={() => s.num < step && setStep(s.num)}
                disabled={s.num > step}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  isDone
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : isCurrent
                    ? 'bg-white border-2 border-emerald-600 text-emerald-700 shadow-sm ring-4 ring-emerald-50'
                    : 'bg-white border border-slate-300 text-slate-400'
                }`}
                aria-label={`Step ${s.num}: ${t(s.labelKey)}`}
              >
                {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
              </button>
              <span
                className={`mt-1.5 text-[11px] font-medium hidden sm:block ${
                  isCurrent ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                }`}
              >
                {t(s.labelKey)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
