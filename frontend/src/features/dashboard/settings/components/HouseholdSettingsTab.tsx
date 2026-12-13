import React from 'react';
import { Loader2, Save } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface HouseholdSettingsTabProps {
  childrenCount: number;
  setChildrenCount: (val: number) => void;
  teenagersCount: number;
  setTeenagersCount: (val: number) => void;
  adultsCount: number;
  setAdultsCount: (val: number) => void;
  elderlyCount: number;
  setElderlyCount: (val: number) => void;
  isSaving: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const HouseholdSettingsTab: React.FC<HouseholdSettingsTabProps> = ({
  childrenCount,
  setChildrenCount,
  teenagersCount,
  setTeenagersCount,
  adultsCount,
  setAdultsCount,
  elderlyCount,
  setElderlyCount,
  isSaving,
  onSubmit,
}) => {
  const { t } = useI18n();

  return (
    <form onSubmit={onSubmit} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
      <p className="text-xs text-slate-500">
        {t('settings.householdDesc')}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <div className="font-semibold text-xs text-slate-800">{t('settings.childrenLabel')}</div>
            <div className="text-[10px] text-slate-400">{t('settings.childrenSub')}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setChildrenCount(Math.max(0, childrenCount - 1))}
              className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
            >
              -
            </button>
            <span className="w-6 text-center text-xs font-bold">{childrenCount}</span>
            <button
              type="button"
              onClick={() => setChildrenCount(childrenCount + 1)}
              className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
            >
              +
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <div className="font-semibold text-xs text-slate-800">{t('settings.teensLabel')}</div>
            <div className="text-[10px] text-slate-400">{t('settings.teensSub')}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTeenagersCount(Math.max(0, teenagersCount - 1))}
              className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
            >
              -
            </button>
            <span className="w-6 text-center text-xs font-bold">{teenagersCount}</span>
            <button
              type="button"
              onClick={() => setTeenagersCount(teenagersCount + 1)}
              className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
            >
              +
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <div className="font-semibold text-xs text-slate-800">{t('settings.adultsLabel')}</div>
            <div className="text-[10px] text-slate-400">{t('settings.adultsSub')}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAdultsCount(Math.max(0, adultsCount - 1))}
              className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
            >
              -
            </button>
            <span className="w-6 text-center text-xs font-bold">{adultsCount}</span>
            <button
              type="button"
              onClick={() => setAdultsCount(adultsCount + 1)}
              className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
            >
              +
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <div className="font-semibold text-xs text-slate-800">{t('settings.elderlyLabel')}</div>
            <div className="text-[10px] text-slate-400">{t('settings.elderlySub')}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setElderlyCount(Math.max(0, elderlyCount - 1))}
              className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
            >
              -
            </button>
            <span className="w-6 text-center text-xs font-bold">{elderlyCount}</span>
            <button
              type="button"
              onClick={() => setElderlyCount(elderlyCount + 1)}
              className="w-7 h-7 rounded-lg border border-slate-300 text-xs font-bold"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-xs text-slate-500 font-medium">
          {t('settings.totalCount')}: <strong>{childrenCount + teenagersCount + adultsCount + elderlyCount}</strong>
        </span>
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isSaving ? t('settings.saving') : t('settings.saveHousehold')}</span>
        </button>
      </div>
    </form>
  );
};
