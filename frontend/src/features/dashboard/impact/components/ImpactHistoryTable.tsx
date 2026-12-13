import React from 'react';
import { Leaf, ArrowRight, Trash2 } from 'lucide-react';
import { SustainabilityActionLog } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import { getLocaleTag, translateModeKey } from '@/i18n/helpers';

interface ImpactHistoryTableProps {
  logs?: SustainabilityActionLog[];
  deletingId: number | null;
  onDeleteLog: (id: number) => void;
}

export const ImpactHistoryTable: React.FC<ImpactHistoryTableProps> = ({
  logs = [],
  deletingId,
  onDeleteLog,
}) => {
  const { language, t } = useI18n();
  const safeLogs = logs || [];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            {t('impact.historyTitle')}
          </h3>
          <p className="text-xs text-slate-500">
            {t('impact.historySub')}
          </p>
        </div>
        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
          {t('impact.recorded', { count: safeLogs.length })}
        </span>
      </div>

      {safeLogs.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
          <Leaf className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="font-semibold text-slate-700">{t('impact.noLogsTitle')}</p>
          <p className="mt-1">
            {t('impact.noLogsSub')}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">{t('impact.colDate')}</th>
                <th className="py-2.5 px-3">{t('impact.colAction')}</th>
                <th className="py-2.5 px-3">{t('impact.colSwitch')}</th>
                <th className="py-2.5 px-3">{t('impact.colDist')}</th>
                <th className="py-2.5 px-3">{t('impact.colSaved')}</th>
                <th className="py-2.5 px-3 text-right">{t('impact.colDel')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {safeLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleDateString(getLocaleTag(language), {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">
                    {log.title || t('impact.colAction')}
                    {log.note && (
                      <span className="block text-[11px] font-normal text-slate-400 truncate max-w-xs">
                        {log.note}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <span>{translateModeKey(log.baseline_mode || 'petrol_car', t)}</span>
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                      <span className="font-medium text-emerald-700">
                        {translateModeKey(log.switched_mode || 'metro_rail', t)}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 font-medium whitespace-nowrap">
                    {log.distance_km.toFixed(1)} km
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      +{log.co2_saved_kg.toFixed(2)} kg
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => onDeleteLog(log.id)}
                      disabled={deletingId === log.id}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                      title="Delete this entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
