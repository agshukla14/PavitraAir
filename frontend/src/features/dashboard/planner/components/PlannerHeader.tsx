import React from 'react';
import { CalendarCheck, Sparkles, ShieldCheck, RotateCw } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { DailyActionPlan, LocationItem, AirQualityData, WeatherData } from '@/shared/types';

interface PlannerHeaderProps {
  plan: DailyActionPlan | null;
  location?: LocationItem;
  airQuality?: AirQualityData | null;
  weather?: WeatherData | null;
  regenerating: boolean;
  onRegenerate: () => void;
  formattedDate: string;
}

export const PlannerHeader: React.FC<PlannerHeaderProps> = ({
  plan,
  location,
  airQuality,
  weather,
  regenerating,
  onRegenerate,
  formattedDate,
}) => {
  const { t } = useI18n();

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
            <CalendarCheck className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
                {t('planner.title', 'Daily Action Planner')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                {formattedDate}
              </span>
              {plan?.generation_source === 'gemini' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-800 border border-purple-200">
                  <Sparkles className="w-3 h-3 text-purple-600" />
                  AI (Gemini)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  Rule-based
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-1">
              {t('planner.subtitle', 'Time-slotted lifestyle interventions mapped to diurnal smog windows and your profile.')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <button
            onClick={onRegenerate}
            disabled={regenerating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
            title="Regenerate today's plan with live atmospheric telemetry"
          >
            <RotateCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
            <span>{regenerating ? t('planner.regenerating', 'Optimizing...') : t('planner.regenerate', 'Regenerate Plan')}</span>
          </button>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-slate-700">Location:</span>
          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-medium">
            {plan?.location_name || location?.name || 'Local Area'}
          </span>
          <span>•</span>
          <span className="font-semibold text-slate-700">Live US AQI:</span>
          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold border border-amber-200">
            {plan?.environmental_context?.aqi ?? airQuality?.aqi ?? 'N/A'} (
            {plan?.environmental_context?.aqi_category ?? airQuality?.category ?? 'Moderate'})
          </span>
          <span>•</span>
          <span className="font-semibold text-slate-700">PM2.5:</span>
          <span className="font-medium text-slate-800">
            {plan?.environmental_context?.pm25 ?? airQuality?.pm25 ?? 'N/A'} µg/m³
          </span>
          <span>•</span>
          <span className="font-semibold text-slate-700">Weather:</span>
          <span className="text-slate-700">
            {plan?.environmental_context?.temperature ?? weather?.temperature ?? 28}°C,{' '}
            {plan?.environmental_context?.weather_description ?? weather?.weather_description ?? 'Fair'}
          </span>
        </div>

        <div className="text-slate-400 text-[11px]">
          Target Date: {plan?.plan_date || 'Today'}
        </div>
      </div>
    </div>
  );
};
