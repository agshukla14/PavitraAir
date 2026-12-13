import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CommunityOverviewResponse, LocationItem } from '@/shared/types';
import { api } from '@/api';
import { useI18n } from '@/context/I18nContext';
import { RotateCw, AlertCircle, Leaf } from 'lucide-react';
import { CommunityHeader } from './CommunityHeader';
import { CommunityKpiCards } from './CommunityKpiCards';
import { ChallengeCard } from './ChallengeCard';
import { CommunityLeaderboard } from './CommunityLeaderboard';

interface CommunityChallengesProps {
  location?: LocationItem;
}

type CategoryFilter = 'all' | 'transport' | 'indoor_air' | 'household' | 'emission_reduction';

const CATEGORY_TABS: Array<{ id: CategoryFilter; key: string }> = [
  { id: 'all', key: 'community.allChallenges' },
  { id: 'transport', key: 'community.transport' },
  { id: 'indoor_air', key: 'community.indoorAir' },
  { id: 'household', key: 'community.household' },
  { id: 'emission_reduction', key: 'community.emissionReduction' },
];

export const CommunityChallenges: React.FC<CommunityChallengesProps> = ({ location }) => {
  const { language, t } = useI18n();
  const [overview, setOverview] = useState<CommunityOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  const fetchOverview = useCallback(async (quiet: boolean = false) => {
    if (!quiet) setIsLoading(true);
    else setIsRefreshing(true);
    setErrorMessage(null);

    try {
      const res = await api.getCommunityOverview();
      if (res.success && res.data) {
        setOverview(res.data);
      } else {
        setErrorMessage(res.message || 'Could not load community challenges data.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to connect to the community challenges service.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview, language]);

  const handleJoin = async (challengeId: number) => {
    setActionLoadingId(challengeId);
    setActionSuccessMessage(null);
    try {
      const res = await api.joinCommunityChallenge(challengeId);
      if (res.success && res.data) {
        setActionSuccessMessage(t('community.joinedToast', { title: res.data.title }));
        await fetchOverview(true);
      } else {
        setErrorMessage(res.message || 'Could not join challenge.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error enrolling in challenge.';
      setErrorMessage(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleLogProgress = async (challengeId: number, increment: number = 1.0) => {
    setActionLoadingId(challengeId);
    setActionSuccessMessage(null);
    try {
      const res = await api.logCommunityProgress(challengeId, { increment });
      if (res.success && res.data) {
        const item = res.data.challenge;
        if (res.data.is_completed) {
          setActionSuccessMessage(t('community.completedToast', { title: item.title, kg: res.data.co2_saved_increment_kg }));
        } else {
          setActionSuccessMessage(t('community.progressToast', { title: item.title, kg: res.data.co2_saved_increment_kg }));
        }
        await fetchOverview(true);
      } else {
        setErrorMessage(res.message || 'Could not log progress on challenge.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error recording challenge progress.';
      setErrorMessage(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleLeave = async (challengeId: number, challengeTitle: string) => {
    if (!window.confirm(t('community.confirmLeave', { title: challengeTitle }))) {
      return;
    }
    setActionLoadingId(challengeId);
    setActionSuccessMessage(null);
    try {
      const res = await api.leaveCommunityChallenge(challengeId);
      if (res.success) {
        setActionSuccessMessage(t('community.withdrawn', { title: challengeTitle }));
        await fetchOverview(true);
      } else {
        setErrorMessage(res.message || 'Could not withdraw from challenge.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error withdrawing from challenge.';
      setErrorMessage(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredChallenges = useMemo(() => {
    if (!overview?.challenges) return [];
    if (selectedCategory === 'all') return overview.challenges;
    return overview.challenges.filter((c) => c.category === selectedCategory);
  }, [overview?.challenges, selectedCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: overview?.challenges?.length || 0 };
    if (overview?.challenges) {
      for (const ch of overview.challenges) {
        counts[ch.category] = (counts[ch.category] || 0) + 1;
      }
    }
    return counts;
  }, [overview?.challenges]);

  if (isLoading && !overview) {
    return (
      <div className="space-y-6 animate-pulse" data-testid="community-loading-skeleton">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-3">
          <div className="h-6 w-56 bg-slate-200 rounded" />
          <div className="h-4 w-96 bg-slate-100 rounded" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200/80 p-4" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4" />
          ))}
        </div>
      </div>
    );
  }

  if (!overview && errorMessage) {
    return (
      <div className="space-y-6" data-testid="community-error-state">
        <div className="bg-white rounded-3xl border border-rose-200/90 p-8 shadow-xs text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">{t('community.unableLoad')}</h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">{errorMessage}</p>
          </div>
          <button
            onClick={() => fetchOverview()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 active:bg-emerald-800 transition-colors cursor-pointer shadow-2xs"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{t('dashboard.retryConnection')}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CommunityHeader
        location={location}
        isRefreshing={isRefreshing}
        actionSuccessMessage={actionSuccessMessage}
        errorMessage={errorMessage}
        onRefresh={() => fetchOverview(true)}
        onDismissSuccess={() => setActionSuccessMessage(null)}
        onDismissError={() => setErrorMessage(null)}
      />

      <CommunityKpiCards
        collectiveImpact={overview?.collective_impact}
        privacyAssurance={overview?.privacy_assurance}
      />

      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORY_TABS.map((tab) => {
          const count = categoryCounts[tab.id] ?? 0;
          const isActive = selectedCategory === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSelectedCategory(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span>{t(tab.key)}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  isActive ? 'bg-slate-800 text-emerald-300' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredChallenges.map((challenge) => (
          <ChallengeCard
            key={challenge.id}
            challenge={challenge}
            isBusy={actionLoadingId === challenge.id}
            onJoin={handleJoin}
            onLogProgress={handleLogProgress}
            onLeave={handleLeave}
          />
        ))}
      </div>

      {filteredChallenges.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
            <Leaf className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">{t('community.noChallenges')}</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {t('community.noChallengesSub')}
          </p>
        </div>
      )}

      {overview?.leaderboard && overview.leaderboard.length > 0 && (
        <CommunityLeaderboard
          leaderboard={overview.leaderboard}
          currentUserRank={overview.current_user_rank}
        />
      )}
    </div>
  );
};
