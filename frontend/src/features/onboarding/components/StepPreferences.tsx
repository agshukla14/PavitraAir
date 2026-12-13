import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { SUSTAINABILITY_OPTIONS, CONCERN_OPTIONS } from './constants';
import { useI18n } from '@/context/I18nContext';

interface StepPreferencesProps {
  workEnvironment: string;
  setWorkEnvironment: (env: string) => void;
  hasAirPurifier: boolean;
  setHasAirPurifier: (has: boolean) => void;
  sustainabilityInterests: string[];
  toggleInterest: (interest: string) => void;
  environmentalConcerns: string[];
  toggleConcern: (concernId: string) => void;
}

export const StepPreferences: React.FC<StepPreferencesProps> = ({
  workEnvironment,
  setWorkEnvironment,
  hasAirPurifier,
  setHasAirPurifier,
  sustainabilityInterests,
  toggleInterest,
  environmentalConcerns,
  toggleConcern,
}) => {
  const { t } = useI18n();
  const envLabels: Record<string, string> = {
    Indoor: t('onboarding.envIndoor'),
    Outdoor: t('onboarding.envOutdoor'),
    Mixed: t('onboarding.envMixed'),
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">{t('onboarding.stepCount', { step: '4' })}</span>
        <h2 className="text-xl font-bold text-slate-900 mt-0.5">{t('onboarding.prefsTitle')}</h2>
        <p className="text-xs text-slate-500">{t('onboarding.prefsSub')}</p>
      </div>

      {/* Work environment & Air purifier */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="block text-xs font-semibold text-slate-700 mb-1.5">{t('settings.workEnv')}</div>
          <div className="grid grid-cols-3 gap-2">
            {['Indoor', 'Outdoor', 'Mixed'].map((env) => (
              <button
                key={env}
                type="button"
                onClick={() => setWorkEnvironment(env)}
                className={`py-2 px-3 rounded-xl border text-xs font-medium text-center transition-all ${
                  workEnvironment === env
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {envLabels[env] || env}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="block text-xs font-semibold text-slate-700 mb-1.5">{t('settings.purifierQ')}</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setHasAirPurifier(true)}
              className={`py-2 px-3 rounded-xl border text-xs font-medium text-center transition-all ${
                hasAirPurifier
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              ✓ {t('settings.yesEquipped')}
            </button>
            <button
              type="button"
              onClick={() => setHasAirPurifier(false)}
              className={`py-2 px-3 rounded-xl border text-xs font-medium text-center transition-all ${
                !hasAirPurifier
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              ✕ {t('settings.notEquipped')}
            </button>
          </div>
        </div>
      </div>

      {/* Sustainability Interests */}
      <div>
        <div className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t('settings.interests')} <span className="text-slate-400 font-normal">{t('onboarding.selectAll')}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SUSTAINABILITY_OPTIONS.map((opt) => {
            const selected = sustainabilityInterests.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggleInterest(opt)}
                className={`p-2.5 rounded-xl border text-xs text-left flex items-center justify-between transition-all ${
                  selected
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-800 font-semibold shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{opt}</span>
                {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Environmental Concerns */}
      <div>
        <div className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t('settings.concerns')} <span className="text-slate-400 font-normal">{t('onboarding.selectAll')}</span>
        </div>
        <div className="space-y-2">
          {CONCERN_OPTIONS.map((c) => {
            const selected = environmentalConcerns.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleConcern(c.id)}
                className={`w-full p-3 rounded-xl border text-left flex items-start justify-between transition-all ${
                  selected
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900 shadow-xs'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold">{c.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{c.desc}</div>
                </div>
                {selected && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
