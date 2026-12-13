import React from 'react';
import { Trophy, TrendingUp, CheckCircle2 } from 'lucide-react';
import { LeaderboardEntry } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface CommunityLeaderboardProps {
  leaderboard: LeaderboardEntry[];
  currentUserRank?: number | null;
}

export const CommunityLeaderboard: React.FC<CommunityLeaderboardProps> = ({
  leaderboard,
  currentUserRank,
}) => {
  const { t } = useI18n();
  if (!leaderboard || leaderboard.length === 0) return null;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900">
              {t('community.leaderboard')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t('community.leaderboardSub')}
          </p>
        </div>

        {currentUserRank && (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold self-start sm:self-auto">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t('community.yourRank', { rank: currentUserRank })}</span>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider text-[10px]">
              <th className="py-2.5 px-3 font-semibold">{t('community.colRank')}</th>
              <th className="py-2.5 px-3 font-semibold">{t('community.colParticipant')}</th>
              <th className="py-2.5 px-3 font-semibold text-center">{t('community.colActive')}</th>
              <th className="py-2.5 px-3 font-semibold text-center">{t('community.colDone')}</th>
              <th className="py-2.5 px-3 font-semibold text-right">{t('community.colSaved')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leaderboard.map((entry) => {
              const isTop1 = entry.rank === 1;
              const isTop2 = entry.rank === 2;
              const isTop3 = entry.rank === 3;

              return (
                <tr
                  key={entry.user_id}
                  className={`transition-colors ${
                    entry.is_current_user
                      ? 'bg-emerald-50/70 font-semibold text-emerald-950'
                      : 'hover:bg-slate-50/80 text-slate-700'
                  }`}
                >
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      {isTop1 ? (
                        <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 font-bold flex items-center justify-center text-xs shadow-2xs">
                          🥇
                        </span>
                      ) : isTop2 ? (
                        <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-xs shadow-2xs">
                          🥈
                        </span>
                      ) : isTop3 ? (
                        <span className="w-6 h-6 rounded-full bg-amber-50 text-amber-800 font-bold flex items-center justify-center text-xs shadow-2xs">
                          🥉
                        </span>
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 font-medium flex items-center justify-center text-xs">
                          #{entry.rank}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {entry.display_name}
                      </span>
                      {entry.is_current_user && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-2xs">
                          {t('community.youBadge')}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-3 text-center text-slate-600">
                    {entry.active_challenges}
                  </td>

                  <td className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                      {entry.completed_challenges > 0 && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                      {entry.completed_challenges}
                    </span>
                  </td>

                  <td className="py-3 px-3 text-right">
                    <span className="font-extrabold text-slate-900">
                      {entry.total_co2_saved_kg.toFixed(1)} <span className="text-[10px] text-slate-400 font-normal">kg</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
