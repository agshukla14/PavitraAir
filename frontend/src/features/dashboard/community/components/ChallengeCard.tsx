import React from 'react';
import {
  Users,
  Trophy,
  Leaf,
  RotateCw,
  CheckCircle2,
  Plus,
  Bus,
  Home,
  Sparkles,
  Clock,
} from 'lucide-react';
import { CommunityChallengeItem } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface ChallengeCardProps {
  challenge: CommunityChallengeItem;
  isBusy: boolean;
  onJoin: (challengeId: number) => void;
  onLogProgress: (challengeId: number, increment: number) => void;
  onLeave: (challengeId: number, title: string) => void;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  transport: Bus,
  indoor_air: Home,
  household: Sparkles,
  emission_reduction: Leaf,
};

const CATEGORY_KEYS: Record<string, string> = {
  transport: 'community.transport',
  indoor_air: 'community.indoorAir',
  household: 'community.household',
  emission_reduction: 'community.emissionReduction',
};

const DIFFICULTY_STYLES: Record<string, { bg: string; text: string; key: string }> = {
  easy: { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', key: 'community.easy' },
  medium: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', key: 'community.medium' },
  hard: { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', key: 'community.hard' },
};

export const ChallengeCard: React.FC<ChallengeCardProps> = ({
  challenge,
  isBusy,
  onJoin,
  onLogProgress,
  onLeave,
}) => {
  const { t } = useI18n();
  const CategoryIcon = CATEGORY_ICONS[challenge.category] || Leaf;
  const diffStyle = DIFFICULTY_STYLES[challenge.difficulty] || DIFFICULTY_STYLES.medium;
  const participation = challenge.user_participation;
  const isEnrolled = !!participation;
  const isCompleted = participation?.is_completed || false;

  return (
    <div
      className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between p-5 shadow-2xs hover:shadow-xs ${
        isCompleted
          ? 'border-emerald-300 ring-1 ring-emerald-200/60 bg-gradient-to-b from-white to-emerald-50/20'
          : isEnrolled
          ? 'border-emerald-200 bg-white'
          : 'border-slate-200/80'
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-700">
            <CategoryIcon className="w-3.5 h-3.5 text-slate-500" />
            <span>{CATEGORY_KEYS[challenge.category] ? t(CATEGORY_KEYS[challenge.category]) : challenge.category}</span>
          </span>

          <div className="flex items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${diffStyle.bg} ${diffStyle.text}`}>
              {t(diffStyle.key)}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-medium">
              <Clock className="w-3 h-3" />
              <span>{challenge.duration_days}d</span>
            </span>
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
            {challenge.title}
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-3">
            {challenge.description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
          <div className="p-2 rounded-xl bg-slate-50/80">
            <div className="text-slate-400 font-medium">{t('community.targetGoal')}</div>
            <div className="font-bold text-slate-800 mt-0.5">
              {challenge.target_value} {challenge.unit}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-emerald-50/60">
            <div className="text-emerald-700 font-medium">{t('community.co2Abatement')}</div>
            <div className="font-bold text-emerald-900 mt-0.5">
              ~{challenge.total_co2_potential_kg} kg
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
          <span className="inline-flex items-center gap-1">
            <Users className="w-3 h-3 text-slate-400" />
            <span>{t('community.enrolledCount', { count: challenge.participant_count })}</span>
          </span>
          {isEnrolled && (
            <span className="font-semibold text-emerald-600 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {t('community.enrolled')}
            </span>
          )}
        </div>
      </div>

      <div className="pt-4 mt-4 border-t border-slate-100">
        {!isEnrolled ? (
          <button
            onClick={() => onJoin(challenge.id)}
            disabled={isBusy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
          >
            {isBusy ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                <span>{t('community.enrolling')}</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>{t('community.join')}</span>
              </>
            )}
          </button>
        ) : (
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700">
                  {isCompleted ? t('community.completedBadge') : t('community.yourProgress')}
                </span>
                <span className="font-bold text-slate-900">
                  {participation.progress_value} / {participation.target_value} {participation.unit} ({participation.progress_percentage}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isCompleted ? 'bg-emerald-500' : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                  }`}
                  style={{ width: `${Math.min(100, participation.progress_percentage)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                <span className="text-emerald-700 font-medium">
                  Saved: {participation.co2_saved_kg} kg CO₂e
                </span>
                {isCompleted && (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t('planner.completed')}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isCompleted ? (
                <button
                  onClick={() => onLogProgress(challenge.id, 1.0)}
                  disabled={isBusy}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
                >
                  {isBusy ? (
                    <RotateCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t('community.logPlusOne')} {challenge.unit}</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center justify-center gap-1.5 border border-emerald-200">
                  <Trophy className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t('community.completedBadge')}</span>
                </div>
              )}

              <button
                onClick={() => onLeave(challenge.id, challenge.title)}
                disabled={isBusy}
                className="px-2.5 py-2 rounded-xl text-[11px] font-medium text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                title={t('community.leave')}
              >
                {t('community.leave')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
