import React from 'react';
import { Loader2, Save } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface LifestyleSettingsTabProps {
  occupation: string;
  setOccupation: (val: string) => void;
  occupations: string[];
  transportationMethod: string;
  setTransportationMethod: (val: string) => void;
  transportMethods: string[];
  commuteDistance: string;
  setCommuteDistance: (val: string) => void;
  commuteDistances: string[];
  commuteTime: string;
  setCommuteTime: (val: string) => void;
  commuteTimes: string[];
  outdoorTime: string;
  setOutdoorTime: (val: string) => void;
  outdoorTimes: string[];
  exerciseFrequency: string;
  setExerciseFrequency: (val: string) => void;
  exerciseFrequencies: string[];
  isSaving: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const LifestyleSettingsTab: React.FC<LifestyleSettingsTabProps> = ({
  occupation,
  setOccupation,
  occupations,
  transportationMethod,
  setTransportationMethod,
  transportMethods,
  commuteDistance,
  setCommuteDistance,
  commuteDistances,
  commuteTime,
  setCommuteTime,
  commuteTimes,
  outdoorTime,
  setOutdoorTime,
  outdoorTimes,
  exerciseFrequency,
  setExerciseFrequency,
  exerciseFrequencies,
  isSaving,
  onSubmit,
}) => {
  const { t } = useI18n();

  return (
    <form onSubmit={onSubmit} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="settings-occupation" className="block text-xs font-semibold text-slate-700 mb-1">{t('settings.occupation')}</label>
          <select
            id="settings-occupation"
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {occupations.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="settings-transport" className="block text-xs font-semibold text-slate-700 mb-1">{t('settings.commuteMode')}</label>
          <select
            id="settings-transport"
            value={transportationMethod}
            onChange={(e) => setTransportationMethod(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {transportMethods.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="settings-commute-distance" className="block text-xs font-semibold text-slate-700 mb-1">{t('settings.commuteDist')}</label>
          <select
            id="settings-commute-distance"
            value={commuteDistance}
            onChange={(e) => setCommuteDistance(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {commuteDistances.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="settings-commute-time" className="block text-xs font-semibold text-slate-700 mb-1">{t('settings.commuteWindow')}</label>
          <select
            id="settings-commute-time"
            value={commuteTime}
            onChange={(e) => setCommuteTime(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {commuteTimes.map((cw) => (
              <option key={cw} value={cw}>{cw}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="settings-outdoor-time" className="block text-xs font-semibold text-slate-700 mb-1">{t('settings.outdoorTime')}</label>
          <select
            id="settings-outdoor-time"
            value={outdoorTime}
            onChange={(e) => setOutdoorTime(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {outdoorTimes.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="settings-exercise" className="block text-xs font-semibold text-slate-700 mb-1">{t('settings.exerciseFreq')}</label>
          <select
            id="settings-exercise"
            value={exerciseFrequency}
            onChange={(e) => setExerciseFrequency(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {exerciseFrequencies.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isSaving ? t('settings.saving') : t('settings.saveLifestyle')}</span>
        </button>
      </div>
    </form>
  );
};
