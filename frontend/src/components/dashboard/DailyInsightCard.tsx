import React from 'react';
import { Sparkles, AlertTriangle, CheckCircle, Wind } from 'lucide-react';
import { AQI_CATEGORY_META } from '../../utils/aqi';
import { AqiCategory } from '../../types';

interface DailyInsightCardProps {
  aqi: number;
  category: AqiCategory;
  pm25?: number | null;
  insight?: string;
  windSpeed?: number | null;
}

export const DailyInsightCard: React.FC<DailyInsightCardProps> = ({
  aqi,
  category,
  pm25,
  insight,
  windSpeed,
}) => {
  const meta = AQI_CATEGORY_META[category] || AQI_CATEGORY_META['Moderate'];

  // Default computed narrative if backend insight text isn't provided
  const narrative =
    insight ||
    `Current air quality is categorized as '${category}' with an index of ${aqi} (US AQI). ` +
      (pm25 && pm25 > 35
        ? `Fine particulates (PM2.5) are at ${pm25.toFixed(1)} µg/m³, which exceeds recommended exposure thresholds. `
        : `Particulate concentrations are within moderate limits. `) +
      meta.action_advice;

  return (
    <div className="bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 text-white rounded-2xl p-6 shadow-sm border border-emerald-950/40 relative overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-emerald-400">
            <Sparkles className="w-4 h-4" />
            <h3 className="text-sm font-bold uppercase tracking-wider">
              Air Quality Intelligence & Atmospheric Guidance
            </h3>
          </div>
          <span className="text-[11px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-medium">
            Rule-Based Environmental Logic
          </span>
        </div>

        {/* Narrative Insight in simple language */}
        <div className="text-base sm:text-lg font-medium leading-relaxed text-slate-100">
          "{narrative}"
        </div>

        {/* Quick action boxes based on returned telemetry */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {/* Box 1: Health Alert */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-semibold text-slate-200 block mb-0.5">Health Guidance</span>
              <span className="text-slate-400">{meta.health_message}</span>
            </div>
          </div>

          {/* Box 2: Action Advice */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-start gap-2.5">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-semibold text-slate-200 block mb-0.5">Recommended Actions</span>
              <span className="text-slate-400">{meta.action_advice}</span>
            </div>
          </div>

          {/* Box 3: Dispersion Telemetry */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-start gap-2.5">
            <Wind className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <span className="font-semibold text-slate-200 block mb-0.5">Atmospheric Dispersion</span>
              <span className="text-slate-400">
                {windSpeed !== undefined && windSpeed !== null && windSpeed < 8
                  ? 'Light surface winds (<8 km/h). Air stagnation promotes pollutant retention.'
                  : 'Active surface winds assist atmospheric particle dilution.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
