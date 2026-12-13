import React from 'react';
import { Users, RotateCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { LocationItem } from '@/shared/types';

interface CommunityHeaderProps {
  location?: LocationItem;
  isRefreshing: boolean;
  actionSuccessMessage: string | null;
  errorMessage: string | null;
  onRefresh: () => void;
  onDismissSuccess: () => void;
  onDismissError: () => void;
}

export const CommunityHeader: React.FC<CommunityHeaderProps> = ({
  location,
  isRefreshing,
  actionSuccessMessage,
  errorMessage,
  onRefresh,
  onDismissSuccess,
  onDismissError,
}) => {
  const { t } = useI18n();

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 shrink-0 shadow-2xs">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {t('community.title', 'Community Clean-Air Challenges')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {t('sidebar.live')}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {t('community.subtitle', { city: location?.name || 'your city' })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-center">
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition-colors disabled:opacity-50 cursor-pointer"
            title={t('community.refresh')}
          >
            <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
            <span>{isRefreshing ? t('indoor.refreshing') : t('community.refresh')}</span>
          </button>
        </div>
      </div>

      {actionSuccessMessage && (
        <div role="status" aria-live="polite" className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button
            onClick={onDismissSuccess}
            className="text-emerald-700 hover:text-emerald-900 font-bold ml-2 text-xs cursor-pointer"
          >
            {t('simulator.dismiss')}
          </button>
        </div>
      )}

      {errorMessage && (
        <div role="alert" aria-live="assertive" className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onRefresh}
              className="text-rose-800 hover:text-rose-950 font-bold underline text-xs cursor-pointer"
            >
              {t('common.retry')}
            </button>
            <button
              onClick={onDismissError}
              className="text-rose-700 hover:text-rose-900 font-bold text-xs cursor-pointer"
            >
              {t('simulator.dismiss')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
