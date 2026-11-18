import React, { useState } from 'react';
import { CleanAirGoal } from '../../types';
import { CheckCircle2, Circle, Target, Award } from 'lucide-react';

interface CleanAirGoalsCardProps {
  initialGoals: CleanAirGoal[];
}

export const CleanAirGoalsCard: React.FC<CleanAirGoalsCardProps> = ({ initialGoals }) => {
  const [goals, setGoals] = useState<CleanAirGoal[]>(initialGoals);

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
            <h3 className="text-base font-bold text-slate-800">Today's Clean Air Goals</h3>
            <p className="text-xs text-slate-500">Simple actions for clean breathing and sustainability</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            {completedCount} / {goals.length} Done ({progressPercent}%)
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
              onClick={() => toggleGoal(goal.id)}
              className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                goal.completed
                  ? 'bg-emerald-50/40 border-emerald-200/80 text-slate-700'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
              }`}
            >
              <button
                type="button"
                className="mt-0.5 text-emerald-600 focus:outline-none"
                aria-label={goal.completed ? 'Mark incomplete' : 'Mark complete'}
              >
                {goal.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-300 hover:text-slate-400" />
                )}
              </button>

              <div className="flex-1">
                <span
                  className={`text-sm font-medium ${
                    goal.completed ? 'line-through text-slate-400' : 'text-slate-800'
                  }`}
                >
                  {goal.title}
                </span>
                <span className="ml-2 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                  {goal.category}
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
            Outstanding! You've accomplished all of today's clean air objectives.
          </span>
        </div>
      )}
    </div>
  );
};
