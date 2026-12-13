import React from 'react';
import { CheckCircle2, Loader2, Save } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface EnvironmentalSettingsTabProps {
  workEnvironment: string;
  setWorkEnvironment: (val: string) => void;
  hasAirPurifier: boolean;
  setHasAirPurifier: (val: boolean) => void;
  sustainabilityInterests: string[];
  sustainabilityOptions: string[];
  onToggleInterest: (interest: string) => void;
  environmentalConcerns: string[];
  concernOptions: Array<{ id: string; label: string }>;
  onToggleConcern: (concernId: string) => void;
  isSaving: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const EnvironmentalSettingsTab: React.FC<EnvironmentalSettingsTabProps> = ({
  workEnvironment,
  setWorkEnvironment,
  hasAirPurifier,
  setHasAirPurifier,
  sustainabilityInterests,
  sustainabilityOptions,
  onToggleInterest,
  environmentalConcerns,
  concernOptions,
  onToggleConcern,
  isSaving,
  onSubmit,
}) => {
  const { t } = useI18n();

  return (
    <form onSubmit={onSubmit} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="settings-work-env" className="block text-xs font-semibold text-slate-700 mb-1">
            {t('settings.workEnv')}
          </label>
          <select
            id="settings-work-env"
            value={workEnvironment}
            onChange={(e) => setWorkEnvironment(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            <option value="Indoor">{t('settings.workIndoor')}</option>
            <option value="Outdoor">{t('settings.workOutdoor')}</option>
            <option value="Mixed">{t('settings.workMixed')}</option>
          </select>
        </div>

        <div>
          <div className="block text-xs font-semibold text-slate-700 mb-1">{t('settings.purifierQ')}</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setHasAirPurifier(true)}
              className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold ${
                hasAirPurifier
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              ✓ {t('settings.yesEquipped')}
            </button>
            <button
              type="button"
              onClick={() => setHasAirPurifier(false)}
              className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold ${
                !hasAirPurifier
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              ✕ {t('settings.notEquipped')}
            </button>
          </div>
        </div>
      </div>

      <div>
        <div className="block text-xs font-semibold text-slate-700 mb-1.5">{t('settings.interests')}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {sustainabilityOptions.map((opt) => {
            const selected = sustainabilityInterests.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onToggleInterest(opt)}
                className={`p-2.5 rounded-xl border text-xs text-left flex items-center justify-between ${
                  selected
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <span>{opt}</span>
                {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="block text-xs font-semibold text-slate-700 mb-1.5">{t('settings.concerns')}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {concernOptions.map((c) => {
            const selected = environmentalConcerns.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onToggleConcern(c.id)}
                className={`p-2.5 rounded-xl border text-xs text-left flex items-center justify-between ${
                  selected
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                <span>{c.label}</span>
                {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isSaving ? t('settings.saving') : t('settings.save')}</span>
        </button>
      </div>
    </form>
  );
};
