import React from 'react';
import { Calculator, TrendingDown, ArrowRight } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface SingleTripCalculatorProps {
  calcBaseline: string;
  setCalcBaseline: (val: string) => void;
  calcAlternative: string;
  setCalcAlternative: (val: string) => void;
  calcDistance: number;
  setCalcDistance: (val: number) => void;
  calcBaselineCo2: number;
  calcAlternativeCo2: number;
  calcSavedCo2: number;
  onRecordInLog: () => void;
}

export const SingleTripCalculator: React.FC<SingleTripCalculatorProps> = ({
  calcBaseline,
  setCalcBaseline,
  calcAlternative,
  setCalcAlternative,
  calcDistance,
  setCalcDistance,
  calcBaselineCo2,
  calcAlternativeCo2,
  calcSavedCo2,
  onRecordInLog,
}) => {
  const { t } = useI18n();
  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-bold tracking-tight">
            {t('impact.tripSimTitle')}
          </h2>
        </div>
        <span className="text-xs text-slate-300">
          {t('impact.tripSimSub')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
          <label htmlFor="calc-baseline" className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block mb-1">
            {t('impact.fromMode')}
          </label>
          <select
            id="calc-baseline"
            value={calcBaseline}
            onChange={(e) => setCalcBaseline(e.target.value)}
            className="w-full bg-slate-900 text-xs font-semibold text-white rounded-lg p-2 border border-slate-600 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="petrol_car">{t('mode.petrol_car')} (170 g/km)</option>
            <option value="diesel_car">{t('mode.diesel_car')} (171 g/km)</option>
            <option value="two_wheeler">{t('mode.two_wheeler')} (55 g/km)</option>
            <option value="carpool">{t('mode.carpool')} (85 g/km)</option>
          </select>
          <div className="text-[10px] text-slate-400 mt-1.5">
            {t('impact.emits')} <span className="text-amber-400 font-bold">{calcBaselineCo2.toFixed(2)} kg CO₂e</span>
          </div>
        </div>

        <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
          <label htmlFor="calc-alternative" className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block mb-1">
            {t('impact.toMode')}
          </label>
          <select
            id="calc-alternative"
            value={calcAlternative}
            onChange={(e) => setCalcAlternative(e.target.value)}
            className="w-full bg-slate-900 text-xs font-semibold text-white rounded-lg p-2 border border-slate-600 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="metro_rail">{t('mode.metro_rail')} (15 g/km)</option>
            <option value="diesel_bus">{t('mode.diesel_bus')} (35 g/km)</option>
            <option value="electric_vehicle">{t('mode.electric_vehicle')} (45 g/km)</option>
            <option value="carpool">{t('mode.carpool')} (85 g/km)</option>
            <option value="cycling">{t('mode.cycling')} (0 g/km)</option>
            <option value="walking">{t('mode.walking')} (0 g/km)</option>
          </select>
          <div className="text-[10px] text-slate-400 mt-1.5">
            {t('impact.emits')} <span className="text-cyan-400 font-bold">{calcAlternativeCo2.toFixed(2)} kg CO₂e</span>
          </div>
        </div>

        <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700">
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="calc-distance" className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              {t('impact.tripDist')}
            </label>
            <span className="text-xs font-bold text-emerald-400">{calcDistance} km</span>
          </div>
          <input
            id="calc-distance"
            type="range"
            min="1"
            max="60"
            value={calcDistance}
            onChange={(e) => setCalcDistance(Number(e.target.value))}
            className="w-full accent-emerald-500 cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400 mt-1">
            <span>1 km</span>
            <span>30 km</span>
            <span>60 km</span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-slate-700/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <TrendingDown className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-xs text-slate-300">
              {t('impact.netReduction')}
            </div>
            <div className="text-lg font-bold text-emerald-400 flex items-center gap-1.5">
              <span>{t('impact.kgCo2Saved', { val: calcSavedCo2.toFixed(2) })}</span>
              {calcBaselineCo2 > 0 && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                  {t('impact.cleaner', { pct: Math.round((calcSavedCo2 / calcBaselineCo2) * 100) })}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={onRecordInLog}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
        >
          <span>{t('impact.recordLog')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
