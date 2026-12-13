import React from 'react';
import { Plus, RotateCw, Check } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface ImpactLogModalProps {
  logFormOpen: boolean;
  onClose: () => void;
  logBaseline: string;
  setLogBaseline: (val: string) => void;
  logSwitched: string;
  setLogSwitched: (val: string) => void;
  logDistance: number;
  setLogDistance: (val: number) => void;
  logTitle: string;
  setLogTitle: (val: string) => void;
  logNote: string;
  setLogNote: (val: string) => void;
  submittingLog: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const ImpactLogModal: React.FC<ImpactLogModalProps> = ({
  logFormOpen,
  onClose,
  logBaseline,
  setLogBaseline,
  logSwitched,
  setLogSwitched,
  logDistance,
  setLogDistance,
  logTitle,
  setLogTitle,
  logNote,
  setLogNote,
  submittingLog,
  onSubmit,
}) => {
  const { t } = useI18n();
  if (!logFormOpen) return null;

  return (
    <div className="bg-white rounded-2xl border border-emerald-300 p-5 shadow-md animate-in fade-in duration-200">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-emerald-600" />
          {t('impact.logModalTitle')}
        </h3>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 text-xs font-bold"
        >
          ✕ {t('common.close')}
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="log-baseline" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('impact.fromMode')}
            </label>
            <select
              id="log-baseline"
              value={logBaseline}
              onChange={(e) => setLogBaseline(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="petrol_car">{t('mode.petrol_car')} (170 g/km)</option>
              <option value="diesel_car">{t('mode.diesel_car')} (171 g/km)</option>
              <option value="two_wheeler">{t('mode.two_wheeler')} (55 g/km)</option>
              <option value="carpool">{t('mode.carpool')} (85 g/km)</option>
            </select>
          </div>

          <div>
            <label htmlFor="log-switched" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('impact.toSwitchedMode')}
            </label>
            <select
              id="log-switched"
              value={logSwitched}
              onChange={(e) => setLogSwitched(e.target.value)}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="metro_rail">{t('mode.metro_rail')} (15 g/km)</option>
              <option value="diesel_bus">{t('mode.diesel_bus')} (35 g/km)</option>
              <option value="electric_vehicle">{t('mode.electric_vehicle')} (45 g/km)</option>
              <option value="carpool">{t('mode.carpool')} (85 g/km)</option>
              <option value="cycling">{t('mode.cycling')} (0 g/km)</option>
              <option value="walking">{t('mode.walking')} (0 g/km)</option>
            </select>
          </div>

          <div>
            <label htmlFor="log-distance" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('impact.distKm')}
            </label>
            <input
              id="log-distance"
              type="number"
              step="0.5"
              min="0.5"
              max="1000"
              value={logDistance}
              onChange={(e) => setLogDistance(Number(e.target.value))}
              className="w-full text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="log-title" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('impact.actionTitle')}
            </label>
            <input
              id="log-title"
              type="text"
              placeholder={t('impact.actionTitlePlaceholder')}
              value={logTitle}
              onChange={(e) => setLogTitle(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="log-note" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('impact.noteLabel')}
            </label>
            <input
              id="log-note"
              type="text"
              placeholder={t('impact.notePlaceholder')}
              value={logNote}
              onChange={(e) => setLogNote(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            disabled={submittingLog}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
          >
            {submittingLog ? (
              <>
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
                <span>{t('impact.submittingLog')}</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{t('impact.submitLog')}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
