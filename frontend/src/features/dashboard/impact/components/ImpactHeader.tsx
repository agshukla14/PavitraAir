import React from 'react';
import { LineChart as LineChartIcon, RotateCw, AlertCircle, ShieldCheck, Plus, Check } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { LocationItem } from '@/shared/types';

interface ImpactHeaderProps {
  location?: LocationItem;
  refreshing: boolean;
  loading: boolean;
  onRefresh: () => void;
  onOpenLogModal: () => void;
  successMessage: string | null;
  onDismissSuccess: () => void;
  error: string | null;
  onDismissError: () => void;
}

export const ImpactHeader: React.FC<ImpactHeaderProps> = ({
  location,
  refreshing,
  loading,
  onRefresh,
  onOpenLogModal,
  successMessage,
  onDismissSuccess,
  error,
  onDismissError,
}) => {
  const { t } = useI18n();

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
            <LineChartIcon className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                {t('impact.title', 'Environmental Impact Calculator')}
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                Empirical CEA/IPCC Factors
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {t('impact.subtitle', 'Quantify personal mobility carbon emissions, model modal shift savings, and log verified eco-actions.')}
            </p>
            {location && (
              <div className="flex items-center gap-1.5 mt-2 text-[11px] text-slate-500 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>{t('impact.activeStation')}: {location.display_name || location.name}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <button
            onClick={onOpenLogModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('impact.logActionBtn')}</span>
          </button>
          <button
            onClick={onRefresh}
            disabled={refreshing || loading}
            aria-label={t('impact.refresh')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-all cursor-pointer disabled:opacity-60"
          >
            <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-emerald-600' : ''}`} />
            <span>{refreshing ? t('indoor.refreshing') : t('impact.refresh')}</span>
          </button>
        </div>
      </div>

      {successMessage && (
        <div role="status" aria-live="polite" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={onDismissSuccess} className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {error && (
        <div role="alert" aria-live="assertive" className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">{t('simulator.notice')} </span>
            {error}
          </div>
          <button onClick={onDismissError} className="text-amber-700 hover:text-amber-900 font-semibold text-xs ml-2 cursor-pointer">
            {t('simulator.dismiss')}
          </button>
        </div>
      )}
    </>
  );
};
