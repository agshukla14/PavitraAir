import React from 'react';
import { Recommendation } from '../../types';
import { Activity, Bus, Home, Sparkles, Check } from 'lucide-react';

interface RecommendationsSectionProps {
  recommendations: Recommendation[];
}

export const RecommendationsSection: React.FC<RecommendationsSectionProps> = ({
  recommendations,
}) => {
  const getIcon = (type: string) => {
    switch (type) {
      case 'outdoor':
        return <Activity className="w-5 h-5 text-emerald-600" />;
      case 'transport':
        return <Bus className="w-5 h-5 text-sky-600" />;
      case 'indoor':
        return <Home className="w-5 h-5 text-indigo-600" />;
      default:
        return <Sparkles className="w-5 h-5 text-emerald-600" />;
    }
  };

  const getBorderColor = (type: string) => {
    switch (type) {
      case 'outdoor':
        return 'border-l-4 border-l-emerald-500';
      case 'transport':
        return 'border-l-4 border-l-sky-500';
      case 'indoor':
        return 'border-l-4 border-l-indigo-500';
      default:
        return 'border-l-4 border-l-emerald-500';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-800">
            Personalized Daily Recommendations
          </h3>
          <p className="text-xs text-slate-500">
            Tailored suggestions to safeguard health and minimize your carbon impact today.
          </p>
        </div>
        <span className="text-xs text-emerald-600 font-medium hidden sm:inline">
          Refreshed hourly
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className={`bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-card transition-all flex flex-col justify-between ${getBorderColor(
              rec.type
            )}`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                  {getIcon(rec.type)}
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {rec.badge}
                </span>
              </div>

              <h4 className="text-sm font-bold text-slate-900 mb-2">
                {rec.title}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {rec.description}
              </p>
            </div>

            {rec.impactTag && (
              <div className="pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50/70 -mx-5 -mb-5 px-5 py-2.5 rounded-b-2xl">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{rec.impactTag}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
