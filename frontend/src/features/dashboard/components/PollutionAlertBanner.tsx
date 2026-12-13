import React, { useState } from 'react';
import { AqiCategory, CaqmGrapStage, DiurnalSmogWindows } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import { getTranslatedAqiMeta } from '@/i18n/helpers';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  ShieldAlert,
  Info,
  ChevronDown,
  ChevronUp,
  Flame,
  Clock,
  Shield,
  Car,
} from 'lucide-react';

interface PollutionAlertBannerProps {
  category: AqiCategory;
  aqi: number;
  caqmGrap?: CaqmGrapStage | null;
  diurnalWindows?: DiurnalSmogWindows | null;
}

export const PollutionAlertBanner: React.FC<PollutionAlertBannerProps> = ({
  category,
  aqi,
  caqmGrap,
  diurnalWindows,
}) => {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const { t } = useI18n();
  const meta = getTranslatedAqiMeta(category, t);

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

  const isGrapActive = Boolean(caqmGrap?.is_active);

  return (
    <div className="space-y-2">
      <div
        className={`rounded-2xl p-4 border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs ${meta.bg_color} ${meta.border_color}`}
      >
        <div className="flex items-center gap-3">
          {getIcon()}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs font-bold uppercase tracking-wider ${meta.text_color}`}>
                {t('banner.pollutionAlert', { aqi, category: meta.category })}
              </span>
              {isGrapActive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white shadow-2xs">
                  <Flame className="w-3 h-3" />
                  CAQM {caqmGrap?.stage_name}: {caqmGrap?.category}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-800 mt-0.5">
              {meta.alert}{' '}
              <span className="text-slate-500 font-normal hidden md:inline">— {meta.action_advice}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          {(isGrapActive || diurnalWindows) && (
            <button
              type="button"
              onClick={() => setDetailsOpen(!detailsOpen)}
              aria-expanded={detailsOpen}
              aria-controls="caqm-diurnal-details"
              className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-xl transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-none"
            >
              <span>{detailsOpen ? t('banner.hideMandates') : t('banner.caqmTiming')}</span>
              {detailsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}

          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 bg-white/80 border border-slate-200/80 px-2.5 py-1 rounded-xl">
            <span>{t('banner.ruleAdvisory')}</span>
          </div>
        </div>
      </div>

      {/* Expanded CAQM GRAP Mandates & Diurnal Smog Inversion Windows */}
      {detailsOpen && (
        <div
          id="caqm-diurnal-details"
          className="rounded-2xl border border-rose-200 bg-white p-4 sm:p-5 shadow-xs space-y-4 animate-in fade-in slide-in-from-top-1"
        >
          {isGrapActive && caqmGrap && (
            <div className="space-y-3 pb-3 border-b border-slate-100">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-rose-600 shrink-0" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{caqmGrap.title}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">{caqmGrap.summary}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-800 shrink-0">
                  {caqmGrap.stage_name}
                </span>
              </div>

              {caqmGrap.key_restrictions && caqmGrap.key_restrictions.length > 0 && (
                <div className="bg-rose-50/70 rounded-xl p-3 border border-rose-100">
                  <span className="text-xs font-bold text-rose-900 flex items-center gap-1.5 mb-2">
                    <Car className="w-3.5 h-3.5" />
                    {t('banner.statutoryRestrictions')}
                  </span>
                  <ul className="text-xs text-rose-800 space-y-1 list-disc list-inside">
                    {caqmGrap.key_restrictions.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {caqmGrap.advisory_for_citizens && caqmGrap.advisory_for_citizens.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-slate-800 block mb-1.5">
                    {t('banner.citizenDirectives')}
                  </span>
                  <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                    {caqmGrap.advisory_for_citizens.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Diurnal Smog Boundary Layer Windows */}
          {diurnalWindows && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>{t('banner.diurnalTitle')}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {diurnalWindows.morning_inversion_window && (
                  <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-amber-900">{t('banner.morningInversion')}</span>
                      <span className="text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                        {diurnalWindows.morning_inversion_window.window}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {diurnalWindows.morning_inversion_window.description}
                    </p>
                  </div>
                )}

                {diurnalWindows.safest_exercise_window && (
                  <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-emerald-900">{t('banner.solarDispersal')}</span>
                      <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                        {diurnalWindows.safest_exercise_window.window}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {diurnalWindows.safest_exercise_window.description}
                    </p>
                  </div>
                )}

                {diurnalWindows.school_commute_advisory && (
                  <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-200/80">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-rose-900">{t('banner.schoolCommute')}</span>
                      <span className="text-[11px] font-semibold text-rose-800 bg-rose-100 px-2 py-0.5 rounded-md">
                        {diurnalWindows.school_commute_advisory.window}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {diurnalWindows.school_commute_advisory.description}
                    </p>
                  </div>
                )}

                {diurnalWindows.evening_peak_window && (
                  <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200/80">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-purple-900">{t('banner.eveningInversion')}</span>
                      <span className="text-[11px] font-semibold text-purple-800 bg-purple-100 px-2 py-0.5 rounded-md">
                        {diurnalWindows.evening_peak_window.window}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {diurnalWindows.evening_peak_window.description}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
