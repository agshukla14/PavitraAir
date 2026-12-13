import React from 'react';
import {
  OCCUPATIONS,
  TRANSPORT_METHODS,
  COMMUTE_DISTANCES,
  COMMUTE_TIMES,
  OUTDOOR_TIMES,
  EXERCISE_FREQUENCIES,
} from './constants';
import { useI18n } from '@/context/I18nContext';

interface StepLifestyleProps {
  occupation: string;
  setOccupation: (occ: string) => void;
  transportationMethod: string;
  setTransportationMethod: (mode: string) => void;
  commuteDistance: string;
  setCommuteDistance: (dist: string) => void;
  commuteTime: string;
  setCommuteTime: (time: string) => void;
  outdoorTime: string;
  setOutdoorTime: (time: string) => void;
  exerciseFrequency: string;
  setExerciseFrequency: (freq: string) => void;
}

export const StepLifestyle: React.FC<StepLifestyleProps> = ({
  occupation,
  setOccupation,
  transportationMethod,
  setTransportationMethod,
  commuteDistance,
  setCommuteDistance,
  commuteTime,
  setCommuteTime,
  outdoorTime,
  setOutdoorTime,
  exerciseFrequency,
  setExerciseFrequency,
}) => {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">{t('onboarding.stepCount', { step: '3' })}</span>
        <h2 className="text-xl font-bold text-slate-900 mt-0.5">{t('onboarding.lifestyleTitle')}</h2>
        <p className="text-xs text-slate-500">{t('onboarding.lifestyleSub')}</p>
      </div>

      <div>
        <div className="block text-xs font-semibold text-slate-700 mb-1.5">{t('settings.occupation')}</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {OCCUPATIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccupation(occ)}
              className={`py-2 px-3 rounded-xl border text-xs font-medium text-left transition-all ${
                occupation === occ
                  ? 'border-emerald-600 bg-emerald-50/80 text-emerald-800 font-semibold shadow-xs'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {occ}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="block text-xs font-semibold text-slate-700 mb-1.5">{t('settings.commuteMode')}</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {TRANSPORT_METHODS.map((tm) => (
            <button
              key={tm.id}
              type="button"
              onClick={() => setTransportationMethod(tm.id)}
              className={`p-2.5 rounded-xl border text-xs font-medium text-left flex items-center gap-2 transition-all ${
                transportationMethod === tm.id
                  ? 'border-emerald-600 bg-emerald-50/80 text-emerald-800 font-semibold shadow-xs'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className="text-base">{tm.icon}</span>
              <span className="truncate">{tm.id}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="onboarding-commute-distance" className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('settings.commuteDist')}
          </label>
          <select
            id="onboarding-commute-distance"
            value={commuteDistance}
            onChange={(e) => setCommuteDistance(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {COMMUTE_DISTANCES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="onboarding-commute-time" className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('settings.commuteWindow')}
          </label>
          <select
            id="onboarding-commute-time"
            value={commuteTime}
            onChange={(e) => setCommuteTime(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {COMMUTE_TIMES.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="onboarding-outdoor-time" className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('settings.outdoorTime')}
          </label>
          <select
            id="onboarding-outdoor-time"
            value={outdoorTime}
            onChange={(e) => setOutdoorTime(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {OUTDOOR_TIMES.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="onboarding-exercise" className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('settings.exerciseFreq')}
          </label>
          <select
            id="onboarding-exercise"
            value={exerciseFrequency}
            onChange={(e) => setExerciseFrequency(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {EXERCISE_FREQUENCIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
