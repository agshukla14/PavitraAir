import React from 'react';
import { Users } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface StepHouseholdProps {
  totalMembers: number;
  householdSize: number;
  setHouseholdSize: (size: number) => void;
  childrenCount: number;
  setChildrenCount: (cnt: number) => void;
  teenagersCount: number;
  setTeenagersCount: (cnt: number) => void;
  adultsCount: number;
  setAdultsCount: (cnt: number) => void;
  elderlyCount: number;
  setElderlyCount: (cnt: number) => void;
}

export const StepHousehold: React.FC<StepHouseholdProps> = ({
  totalMembers,
  householdSize,
  setHouseholdSize,
  childrenCount,
  setChildrenCount,
  teenagersCount,
  setTeenagersCount,
  adultsCount,
  setAdultsCount,
  elderlyCount,
  setElderlyCount,
}) => {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">{t('onboarding.stepCount', { step: '2' })}</span>
        <h2 className="text-xl font-bold text-slate-900 mt-0.5">{t('onboarding.householdTitle')}</h2>
        <p className="text-xs text-slate-500">
          {t('onboarding.householdSub')}
        </p>
      </div>

      {/* Validation Notice Banner */}
      <div
        className={`p-3.5 rounded-xl border text-xs flex items-center justify-between transition-colors ${
          totalMembers === householdSize
            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}
      >
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 shrink-0" />
          <span>
            {t('onboarding.membersEntered', { entered: String(totalMembers), total: String(householdSize) })}
          </span>
        </div>
        {totalMembers === householdSize ? (
          <span className="text-[10px] font-bold bg-emerald-200/80 text-emerald-900 px-2 py-0.5 rounded-full">
            ✓ {t('onboarding.matched')}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setHouseholdSize(totalMembers)}
            className="text-[10px] font-bold underline cursor-pointer hover:text-amber-900"
          >
            {t('onboarding.updateSize', { count: String(totalMembers) })}
          </button>
        )}
      </div>

      <div className="space-y-3.5">
        {/* Children below 12 */}
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300">
          <div>
            <div className="font-semibold text-xs text-slate-800">{t('settings.childrenLabel')}</div>
            <div className="text-[11px] text-slate-500">{t('onboarding.childSub')}</div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setChildrenCount(Math.max(0, childrenCount - 1))}
              className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
            >
              -
            </button>
            <span className="w-6 text-center font-bold text-xs text-slate-800">{childrenCount}</span>
            <button
              type="button"
              onClick={() => setChildrenCount(childrenCount + 1)}
              className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
            >
              +
            </button>
          </div>
        </div>

        {/* Teenagers 12-17 */}
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300">
          <div>
            <div className="font-semibold text-xs text-slate-800">{t('settings.teensLabel')}</div>
            <div className="text-[11px] text-slate-500">{t('onboarding.teenSub')}</div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTeenagersCount(Math.max(0, teenagersCount - 1))}
              className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
            >
              -
            </button>
            <span className="w-6 text-center font-bold text-xs text-slate-800">{teenagersCount}</span>
            <button
              type="button"
              onClick={() => setTeenagersCount(teenagersCount + 1)}
              className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
            >
              +
            </button>
          </div>
        </div>

        {/* Adults 18-60 */}
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300">
          <div>
            <div className="font-semibold text-xs text-slate-800">{t('settings.adultsLabel')}</div>
            <div className="text-[11px] text-slate-500">{t('onboarding.adultSub')}</div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setAdultsCount(Math.max(0, adultsCount - 1))}
              className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
            >
              -
            </button>
            <span className="w-6 text-center font-bold text-xs text-slate-800">{adultsCount}</span>
            <button
              type="button"
              onClick={() => setAdultsCount(adultsCount + 1)}
              className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
            >
              +
            </button>
          </div>
        </div>

        {/* Elderly above 60 */}
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300">
          <div>
            <div className="font-semibold text-xs text-slate-800">{t('settings.elderlyLabel')}</div>
            <div className="text-[11px] text-slate-500">{t('onboarding.elderlySub')}</div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setElderlyCount(Math.max(0, elderlyCount - 1))}
              className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
            >
              -
            </button>
            <span className="w-6 text-center font-bold text-xs text-slate-800">{elderlyCount}</span>
            <button
              type="button"
              onClick={() => setElderlyCount(elderlyCount + 1)}
              className="w-7 h-7 rounded-lg border border-slate-300 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-100"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
