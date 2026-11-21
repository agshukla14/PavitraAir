import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CommunityOverviewResponse,
  LocationItem,
} from '../../types';
import { api } from '../../services/api';
import {
  Users,
  Flame,
  Trophy,
  Leaf,
  Trees,
  RotateCw,
  ShieldCheck,
  CheckCircle2,
  Plus,
  Bus,
  Home,
  Sparkles,
  AlertCircle,
  Clock,
  TrendingUp,
  Info,
} from 'lucide-react';

interface CommunityChallengesProps {
  location?: LocationItem;
}

type CategoryFilter = 'all' | 'transport' | 'indoor_air' | 'household' | 'emission_reduction';

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All Challenges' },
  { id: 'transport', label: 'Transport' },
  { id: 'indoor_air', label: 'Indoor Air' },
  { id: 'household', label: 'Household' },
  { id: 'emission_reduction', label: 'Emission Reduction' },
];

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  transport: Bus,
  indoor_air: Home,
  household: Sparkles,
  emission_reduction: Leaf,
};

const CATEGORY_LABELS: Record<string, string> = {
  transport: 'Transport',
  indoor_air: 'Indoor Air',
  household: 'Household',
  emission_reduction: 'Emission Reduction',
};

const DIFFICULTY_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  easy: { bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', label: 'Easy' },
  medium: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', label: 'Medium' },
  hard: { bg: 'bg-rose-50 border-rose-200', text: 'text-rose-700', label: 'Challenging' },
};

export const CommunityChallenges: React.FC<CommunityChallengesProps> = ({ location }) => {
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
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to connect to the community challenges service.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Handle joining a challenge
  const handleJoin = async (challengeId: number) => {
    setActionLoadingId(challengeId);
    setActionSuccessMessage(null);
    try {
      const res = await api.joinCommunityChallenge(challengeId);
      if (res.success && res.data) {
        setActionSuccessMessage(`Successfully enrolled in "${res.data.title}"!`);
        await fetchOverview(true);
      } else {
        setErrorMessage(res.message || 'Failed to join challenge.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error joining challenge.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle logging progress
  const handleLogProgress = async (challengeId: number, increment: number = 1.0) => {
    setActionLoadingId(challengeId);
    setActionSuccessMessage(null);
    try {
      const res = await api.logCommunityProgress(challengeId, { increment });
      if (res.success && res.data) {
        const item = res.data;
        if (item.is_completed) {
          setActionSuccessMessage(`🎉 Milestone Achieved! You completed "${item.challenge.title}"! (+${item.co2_saved_increment_kg} kg CO₂e saved)`);
        } else {
          setActionSuccessMessage(`Progress saved! (+${increment} ${item.challenge.unit}, +${item.co2_saved_increment_kg} kg CO₂e saved)`);
        }
        await fetchOverview(true);
      } else {
        setErrorMessage(res.message || 'Failed to log challenge progress.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error logging challenge progress.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Handle leaving a challenge
  const handleLeave = async (challengeId: number, challengeTitle: string) => {
    if (!window.confirm(`Are you sure you want to withdraw from "${challengeTitle}"? Your progress on this challenge will be reset.`)) {
      return;
    }

    setActionLoadingId(challengeId);
    setActionSuccessMessage(null);
    try {
      const res = await api.leaveCommunityChallenge(challengeId);
      if (res.success) {
        setActionSuccessMessage(`Withdrawn from "${challengeTitle}".`);
        await fetchOverview(true);
      } else {
        setErrorMessage(res.message || 'Failed to leave challenge.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error leaving challenge.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Filter challenges by category
  const filteredChallenges = useMemo(() => {
    if (!overview?.challenges) return [];
    if (selectedCategory === 'all') return overview.challenges;
    return overview.challenges.filter((c) => c.category === selectedCategory);
  }, [overview?.challenges, selectedCategory]);

  // Counts per category
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: overview?.challenges?.length || 0 };
    overview?.challenges?.forEach((c) => {
      counts[c.category] = (counts[c.category] || 0) + 1;
    });
    return counts;
  }, [overview?.challenges]);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Skeleton Header */}
        <div className="h-24 bg-white rounded-3xl border border-slate-200/80 p-6 flex justify-between items-center">
          <div className="space-y-2.5">
            <div className="h-6 w-64 bg-slate-200 rounded-lg" />
            <div className="h-4 w-96 bg-slate-100 rounded-lg" />
          </div>
          <div className="h-9 w-24 bg-slate-200 rounded-xl" />
        </div>

        {/* Skeleton KPI Banner */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
              <div className="h-4 w-28 bg-slate-200 rounded" />
              <div className="h-7 w-20 bg-slate-300 rounded" />
            </div>
          ))}
        </div>

        {/* Skeleton Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
              <div className="h-5 w-32 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
              <div className="h-4 w-3/4 bg-slate-100 rounded" />
              <div className="h-10 w-full bg-slate-200 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state when overview failed to load initially
  if (!overview && errorMessage) {
    return (
      <div className="space-y-6" data-testid="community-error-state">
        <div className="bg-white rounded-3xl border border-rose-200/90 p-8 shadow-xs text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">Unable to Load Community Challenges</h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">{errorMessage}</p>
          </div>
          <button
            onClick={() => fetchOverview()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 active:bg-emerald-800 transition-colors cursor-pointer shadow-2xs"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Retry Connection</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 shrink-0 shadow-2xs">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  Community Clean-Air Challenges
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Live Social Impact
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Collaborate with fellow residents in {location?.name || 'your city'} to eliminate tailpipe smog,
                purify indoor environments, and track collective climate progress.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center">
            <button
              onClick={() => fetchOverview(true)}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition-colors disabled:opacity-50 cursor-pointer"
              title="Refresh community stats"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
              <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Success Alert Banner */}
        {actionSuccessMessage && (
          <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionSuccessMessage}</span>
            </div>
            <button
              onClick={() => setActionSuccessMessage(null)}
              className="text-emerald-700 hover:text-emerald-900 font-bold ml-2 text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Error Alert Banner */}
        {errorMessage && (
          <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => fetchOverview(true)}
                className="text-rose-800 hover:text-rose-950 font-bold underline text-xs cursor-pointer"
              >
                Retry
              </button>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-rose-700 hover:text-rose-900 font-bold text-xs cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Collective Impact KPI Banner */}
      {overview?.collective_impact && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Total Members */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Community Members
                </span>
                <Users className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {overview.collective_impact.total_members}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Active registered eco-citizens
              </div>
            </div>

            {/* Active Enrollments */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Active Enrollments
                </span>
                <Flame className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {overview.collective_impact.active_enrollments}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Ongoing clean-air challenges
              </div>
            </div>

            {/* Completed Challenges */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Completed Milestones
                </span>
                <Trophy className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 tracking-tight">
                {overview.collective_impact.total_completed_challenges}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Fully achieved community goals
              </div>
            </div>

            {/* Cumulative CO2 Saved */}
            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-4 sm:p-5 text-white shadow-2xs">
              <div className="flex items-center justify-between text-emerald-100 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Total CO₂e Saved
                </span>
                <Leaf className="w-4 h-4 text-emerald-200" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {overview.collective_impact.total_co2_saved_kg.toFixed(1)}{' '}
                <span className="text-sm font-medium text-emerald-200">kg</span>
              </div>
              <div className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded-md bg-emerald-800/60 text-[11px] text-emerald-100 font-medium">
                <Trees className="w-3 h-3 text-emerald-300" />
                <span>≈ {overview.collective_impact.tree_seedlings_equivalent} tree seedlings (10y)</span>
              </div>
            </div>
          </div>

          {/* Scientific Transparency Footnote */}
          <div className="flex items-start gap-2 px-3 py-1.5 text-[11px] text-slate-400 leading-relaxed">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span>{overview.collective_impact.impact_disclaimer}</span>
          </div>
        </div>
      )}

      {/* 3. Privacy Protection Assurance Card */}
      {overview?.privacy_assurance && (
        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex items-start gap-3.5 shadow-2xs">
          <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xs sm:text-sm font-bold text-emerald-950 flex items-center gap-2">
              <span>Strict Privacy Protection</span>
              <span className="px-2 py-0.2 rounded text-[10px] font-semibold bg-emerald-200/60 text-emerald-800">
                Zero PII Public Exposure
              </span>
            </h3>
            <p className="text-xs text-emerald-900/80 leading-relaxed">
              {overview.privacy_assurance}
            </p>
          </div>
        </div>
      )}

      {/* 4. Category Filter Tabs */}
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
              <span>{tab.label}</span>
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

      {/* 5. Challenges Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredChallenges.map((challenge) => {
          const CategoryIcon = CATEGORY_ICONS[challenge.category] || Leaf;
          const diffStyle = DIFFICULTY_STYLES[challenge.difficulty] || DIFFICULTY_STYLES.medium;
          const participation = challenge.user_participation;
          const isEnrolled = !!participation;
          const isCompleted = participation?.is_completed || false;
          const isBusy = actionLoadingId === challenge.id;

          return (
            <div
              key={challenge.id}
              className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between p-5 shadow-2xs hover:shadow-xs ${
                isCompleted
                  ? 'border-emerald-300 ring-1 ring-emerald-200/60 bg-gradient-to-b from-white to-emerald-50/20'
                  : isEnrolled
                  ? 'border-emerald-200 bg-white'
                  : 'border-slate-200/80'
              }`}
            >
              {/* Card Top / Header */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  {/* Category Pill */}
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-700">
                    <CategoryIcon className="w-3.5 h-3.5 text-slate-500" />
                    <span>{CATEGORY_LABELS[challenge.category] || challenge.category}</span>
                  </span>

                  {/* Difficulty & Duration Badges */}
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${diffStyle.bg} ${diffStyle.text}`}>
                      {diffStyle.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-medium">
                      <Clock className="w-3 h-3" />
                      <span>{challenge.duration_days}d</span>
                    </span>
                  </div>
                </div>

                {/* Title & Description */}
                <div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                    {challenge.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-3">
                    {challenge.description}
                  </p>
                </div>

                {/* Target & Potential Metrics */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                  <div className="p-2 rounded-xl bg-slate-50/80">
                    <div className="text-slate-400 font-medium">Target Goal</div>
                    <div className="font-bold text-slate-800 mt-0.5">
                      {challenge.target_value} {challenge.unit}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-emerald-50/60">
                    <div className="text-emerald-700 font-medium">CO₂e Abatement</div>
                    <div className="font-bold text-emerald-900 mt-0.5">
                      ~{challenge.total_co2_potential_kg} kg
                    </div>
                  </div>
                </div>

                {/* Participant Count Footnote */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3 text-slate-400" />
                    <span>{challenge.participant_count} {challenge.participant_count === 1 ? 'member' : 'members'} enrolled</span>
                  </span>
                  {isEnrolled && (
                    <span className="font-semibold text-emerald-600 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Enrolled
                    </span>
                  )}
                </div>
              </div>

              {/* Card Bottom / Action & Progress */}
              <div className="pt-4 mt-4 border-t border-slate-100">
                {!isEnrolled ? (
                  <button
                    onClick={() => handleJoin(challenge.id)}
                    disabled={isBusy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
                  >
                    {isBusy ? (
                      <>
                        <RotateCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Enrolling...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Join Challenge</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="space-y-3">
                    {/* Progress Bar & Status */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-700">
                          {isCompleted ? 'Challenge Completed!' : 'Your Progress'}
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
                            Completed
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                      {!isCompleted ? (
                        <button
                          onClick={() => handleLogProgress(challenge.id, 1.0)}
                          disabled={isBusy}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
                        >
                          {isBusy ? (
                            <RotateCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Log +1 {challenge.unit}</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <div className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold flex items-center justify-center gap-1.5 border border-emerald-200">
                          <Trophy className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Goal Achieved!</span>
                        </div>
                      )}

                      <button
                        onClick={() => handleLeave(challenge.id, challenge.title)}
                        disabled={isBusy}
                        className="px-2.5 py-2 rounded-xl text-[11px] font-medium text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                        title="Withdraw from challenge"
                      >
                        Leave
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredChallenges.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
            <Leaf className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No challenges found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            There are no active challenges in the selected category right now. Select "All Challenges" to view available initiatives.
          </p>
          <button
            onClick={() => setSelectedCategory('all')}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold text-xs hover:bg-slate-200 transition-colors cursor-pointer"
          >
            Show All Challenges
          </button>
        </div>
      )}

      {/* 6. Privacy-Safe Community Leaderboard Section */}
      {overview?.leaderboard && overview.leaderboard.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <h2 className="text-lg font-bold text-slate-900">
                  Community Clean-Air Leaderboard
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Top contributors ranked by total verified CO₂e abatement. All participant names are privacy-anonymized.
              </p>
            </div>

            {overview.current_user_rank && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold self-start sm:self-auto">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>Your Community Rank: #{overview.current_user_rank}</span>
              </div>
            )}
          </div>

          {/* Leaderboard Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3 font-semibold">Rank</th>
                  <th className="py-2.5 px-3 font-semibold">Participant</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Active Quests</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Completed</th>
                  <th className="py-2.5 px-3 font-semibold text-right">CO₂e Abatement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.leaderboard.map((entry) => {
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
                      {/* Rank */}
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

                      {/* Participant Call sign */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">
                            {entry.display_name}
                          </span>
                          {entry.is_current_user && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-2xs">
                              You
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Active Quests */}
                      <td className="py-3 px-3 text-center text-slate-600">
                        {entry.active_challenges}
                      </td>

                      {/* Completed */}
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          {entry.completed_challenges > 0 && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                          {entry.completed_challenges}
                        </span>
                      </td>

                      {/* CO2 Abatement */}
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
      )}
    </div>
  );
};
