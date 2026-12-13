import React from 'react';
import { Users, Flame, Trophy, Leaf, Trees, Info, ShieldCheck } from 'lucide-react';
import { CommunityCollectiveImpact } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface CommunityKpiCardsProps {
  collectiveImpact?: CommunityCollectiveImpact | null;
  privacyAssurance?: string;
}

export const CommunityKpiCards: React.FC<CommunityKpiCardsProps> = ({
  collectiveImpact,
  privacyAssurance,
}) => {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      {collectiveImpact && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  {t('community.members')}
                </span>
                <Users className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {collectiveImpact.total_members}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {t('community.membersSub')}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  {t('community.enrollments')}
                </span>
                <Flame className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {collectiveImpact.active_enrollments}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {t('community.enrollmentsSub')}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  {t('community.milestones')}
                </span>
                <Trophy className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 tracking-tight">
                {collectiveImpact.total_completed_challenges}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {t('community.milestonesSub')}
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-4 sm:p-5 text-white shadow-2xs">
              <div className="flex items-center justify-between text-emerald-100 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {t('community.totalSaved')}
                </span>
                <Leaf className="w-4 h-4 text-emerald-200" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {collectiveImpact.total_co2_saved_kg.toFixed(1)}{' '}
                <span className="text-sm font-medium text-emerald-200">kg</span>
              </div>
              <div className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded-md bg-emerald-800/60 text-[11px] text-emerald-100 font-medium">
                <Trees className="w-3 h-3 text-emerald-300" />
                <span>{t('community.seedlings10y', { count: collectiveImpact.tree_seedlings_equivalent })}</span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 px-3 py-1.5 text-[11px] text-slate-400 leading-relaxed">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span>{collectiveImpact.impact_disclaimer}</span>
          </div>
        </div>
      )}

      {privacyAssurance && (
        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex items-start gap-3.5 shadow-2xs">
          <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xs sm:text-sm font-bold text-emerald-950 flex items-center gap-2">
              <span>{t('community.privacyTitle')}</span>
              <span className="px-2 py-0.2 rounded text-[10px] font-semibold bg-emerald-200/60 text-emerald-800">
                {t('community.zeroPii')}
              </span>
            </h3>
            <p className="text-xs text-emerald-900/80 leading-relaxed">
              {privacyAssurance}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
