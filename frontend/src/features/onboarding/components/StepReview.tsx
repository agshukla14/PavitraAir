import React from 'react';
import { User, Users, Car, Leaf, Edit3 } from 'lucide-react';
import { LocationItem } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface StepReviewProps {
  fullName: string;
  ageGroup: string;
  selectedLocation: LocationItem;
  householdSize: number;
  totalMembers: number;
  childrenCount: number;
  teenagersCount: number;
  adultsCount: number;
  elderlyCount: number;
  occupation: string;
  transportationMethod: string;
  commuteDistance: string;
  commuteTime: string;
  outdoorTime: string;
  exerciseFrequency: string;
  workEnvironment: string;
  hasAirPurifier: boolean;
  environmentalConcerns: string[];
  onNavigateStep: (step: number) => void;
}

export const StepReview: React.FC<StepReviewProps> = ({
  fullName,
  ageGroup,
  selectedLocation,
  householdSize,
  totalMembers,
  childrenCount,
  teenagersCount,
  adultsCount,
  elderlyCount,
  occupation,
  transportationMethod,
  commuteDistance,
  commuteTime,
  outdoorTime,
  exerciseFrequency,
  workEnvironment,
  hasAirPurifier,
  environmentalConcerns,
  onNavigateStep,
}) => {
  const { t } = useI18n();

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">{t('onboarding.stepCount', { step: '5' })}</span>
        <h2 className="text-xl font-bold text-slate-900 mt-0.5">{t('onboarding.reviewTitle')}</h2>
        <p className="text-xs text-slate-500">
          {t('onboarding.reviewSub')}
        </p>
      </div>

      <div className="space-y-3 text-xs">
        {/* Demographics Card */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2.5">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('onboarding.basicDetails')}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateStep(1)}
              className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
            >
              <Edit3 className="w-3 h-3" /> {t('onboarding.edit')}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-700">
            <div>
              <strong>{t('settings.fullName')}:</strong> {fullName}
            </div>
            <div>
              <strong>{t('settings.ageGroup')}:</strong> {ageGroup}
            </div>
            <div>
              <strong>{t('onboarding.cityLabel')}:</strong> {selectedLocation.display_name}
            </div>
            <div>
              <strong>{t('settings.householdSize')}:</strong> {householdSize} {t('onboarding.membersUnit')}
            </div>
          </div>
        </div>

        {/* Household Composition */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2.5">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('onboarding.householdBreakdown', { count: String(totalMembers) })}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateStep(2)}
              className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
            >
              <Edit3 className="w-3 h-3" /> {t('onboarding.edit')}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700">
            <div>
              {t('settings.childrenLabel')}: <strong>{childrenCount}</strong>
            </div>
            <div>
              {t('settings.teensLabel')}: <strong>{teenagersCount}</strong>
            </div>
            <div>
              {t('settings.adultsLabel')}: <strong>{adultsCount}</strong>
            </div>
            <div>
              {t('settings.elderlyLabel')}: <strong>{elderlyCount}</strong>
            </div>
          </div>
        </div>

        {/* Lifestyle & Commute */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2.5">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <Car className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('onboarding.lifestyleCommute')}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateStep(3)}
              className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
            >
              <Edit3 className="w-3 h-3" /> {t('onboarding.edit')}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-slate-700">
            <div>
              <strong>{t('settings.occupation')}:</strong> {occupation}
            </div>
            <div>
              <strong>{t('settings.commuteMode')}:</strong> {transportationMethod}
            </div>
            <div>
              <strong>{t('settings.commuteDist')}:</strong> {commuteDistance}
            </div>
            <div>
              <strong>{t('settings.commuteWindow')}:</strong> {commuteTime}
            </div>
            <div>
              <strong>{t('settings.outdoorTime')}:</strong> {outdoorTime}
            </div>
            <div>
              <strong>{t('settings.exerciseFreq')}:</strong> {exerciseFrequency}
            </div>
          </div>
        </div>

        {/* Environmental & Air Purifier */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2.5">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <Leaf className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('onboarding.indoorEnv')}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateStep(4)}
              className="text-emerald-700 hover:underline flex items-center gap-1 font-semibold"
            >
              <Edit3 className="w-3 h-3" /> {t('onboarding.edit')}
            </button>
          </div>
          <div className="space-y-1.5 text-slate-700">
            <div>
              <strong>{t('settings.workEnv')}:</strong> {workEnvironment}
            </div>
            <div>
              <strong>{t('settings.purifierQ')}</strong> {hasAirPurifier ? t('settings.yesEquipped') : t('settings.notEquipped')}
            </div>
            <div>
              <strong>{t('settings.concerns')}:</strong> {environmentalConcerns.join(', ') || t('onboarding.noneSelected')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
