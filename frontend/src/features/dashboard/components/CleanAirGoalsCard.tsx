import React, { useState } from 'react';
import { CleanAirGoal } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import { CheckCircle2, Circle, Target, Award } from 'lucide-react';

interface CleanAirGoalsCardProps {
  initialGoals: CleanAirGoal[];
}

export const CleanAirGoalsCard: React.FC<CleanAirGoalsCardProps> = ({ initialGoals }) => {
  const { t } = useI18n();
  const [goals, setGoals] = useState<CleanAirGoal[]>(initialGoals);

  const GOAL_KEY_BY_ID: Record<string, string> = {
    g1: 'goals.goal1',
    g2: 'goals.goal2',
    g3: 'goals.goal3',
    g4: 'goals.goal4',
  };
  const CAT_KEY_BY_NAME: Record<string, string> = {
    Health: 'goals.catHealth',
    Commute: 'goals.catCommute',
    Indoor: 'goals.catIndoor',
    Lifestyle: 'goals.catLifestyle',
  };

  const toggleGoal = (id: string) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g))
    );
  };

  const completedCount = goals.filter((g) => g.completed).length;
  const progressPercent = Math.round((completedCount / goals.length) * 100);

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-sm transition-all">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">{t('goals.title')}</h3>
            <p className="text-xs text-slate-500">{t('goals.subtitle')}</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            {t('goals.done', { done: completedCount, total: goals.length, pct: progressPercent })}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 rounded-full h-2 mb-5 overflow-hidden">
        <div
          className="bg-emerald-500 h-full rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Checklist items */}
      <div className="space-y-3">
        {goals.map((goal) => {
          return (
            <div
              key={goal.id}
              role="button"
              tabIndex={0}
              onClick={() => toggleGoal(goal.id)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  toggleGoal(goal.id);
                }
              }}
              aria-label={`Toggle clean air goal: ${goal.title}`}
              className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none focus-visible:outline-emerald-600 ${
                goal.completed
                  ? 'bg-emerald-50/40 border-emerald-200/80 text-slate-700'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
              }`}
            >
              <span
                className="mt-0.5 text-emerald-600 inline-flex items-center"
                aria-hidden="true"
              >
                {goal.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-300 hover:text-slate-400" />
                )}
              </span>

              <div className="flex-1">
                <span
                  className={`text-sm font-medium ${
                    goal.completed ? 'line-through text-slate-400' : 'text-slate-800'
                  }`}
                >
                  {GOAL_KEY_BY_ID[goal.id] ? t(GOAL_KEY_BY_ID[goal.id], goal.title) : goal.title}
                </span>
                <span className="ml-2 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                  {CAT_KEY_BY_NAME[goal.category] ? t(CAT_KEY_BY_NAME[goal.category], goal.category) : goal.category}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {progressPercent === 100 && (
        <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in">
          <Award className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-medium">
            {t('goals.allDone')}
          </span>
        </div>
      )}
    </div>
  );
};
