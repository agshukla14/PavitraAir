import React from 'react';
import { AqiCategory } from '../../types';
import { AQI_CATEGORY_META } from '../../utils/aqi';
import { AlertCircle, AlertTriangle, CheckCircle, ShieldAlert, Info } from 'lucide-react';

interface PollutionAlertBannerProps {
  category: AqiCategory;
  aqi: number;
}

export const PollutionAlertBanner: React.FC<PollutionAlertBannerProps> = ({ category, aqi }) => {
  const meta = AQI_CATEGORY_META[category] || AQI_CATEGORY_META['Moderate'];

  const getIcon = () => {
    switch (category) {
      case 'Good':
        return <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />;
      case 'Moderate':
        return <Info className="w-5 h-5 text-amber-600 shrink-0" />;
      case 'Unhealthy for Sensitive Groups':
        return <AlertTriangle className="w-5 h-5 text-orange-600 shrink-0" />;
      case 'Unhealthy':
        return <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />;
      case 'Very Unhealthy':
      case 'Hazardous':
        return <ShieldAlert className="w-5 h-5 text-purple-700 shrink-0" />;
      default:
        return <Info className="w-5 h-5 text-slate-600 shrink-0" />;
    }
  };

  return (
    <div
      className={`rounded-2xl p-4 border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs ${meta.bg_color} ${meta.border_color}`}
    >
      <div className="flex items-center gap-3">
        {getIcon()}
        <div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold uppercase tracking-wider ${meta.text_color}`}>
              Pollution Alert • US AQI {aqi} ({meta.category})
            </span>
          </div>
          <p className="text-xs sm:text-sm font-medium text-slate-800 mt-0.5">
            {meta.alert} <span className="text-slate-500 font-normal hidden md:inline">— {meta.action_advice}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 bg-white/80 border border-slate-200/80 px-2.5 py-1 rounded-xl shrink-0 self-end sm:self-center">
        <span>Rule-based Advisory</span>
      </div>
    </div>
  );
};
