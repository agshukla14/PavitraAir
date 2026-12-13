import React from 'react';
import { Info, ChevronDown, ChevronUp } from 'lucide-react';
import { AssumptionItem } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface SimulatorAssumptionsProps {
  methodologyNotes?: string;
  assumptions: AssumptionItem[];
  showAssumptions: boolean;
  onToggleAssumptions: () => void;
}

export const SimulatorAssumptions: React.FC<SimulatorAssumptionsProps> = ({
  methodologyNotes,
  assumptions,
  showAssumptions,
  onToggleAssumptions,
}) => {
  const { t } = useI18n();
  return (
    <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
      <button
        onClick={onToggleAssumptions}
        className="w-full flex items-center justify-between text-left text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-emerald-600" />
          <span>{t('simulator.assumptionsTitle')}</span>
        </div>
        {showAssumptions ? (
          <ChevronUp className="w-4 h-4 text-slate-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500" />
        )}
      </button>

      {showAssumptions && (
        <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-3 animate-in fade-in">
          {methodologyNotes && (
            <p className="text-[11px] leading-relaxed text-slate-500">
              {methodologyNotes}
            </p>
          )}

          {assumptions.length > 0 && (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-slate-300 text-slate-700 font-semibold">
                    <th className="py-1 px-2">{t('simulator.param')}</th>
                    <th className="py-1 px-2">{t('simulator.value')}</th>
                    <th className="py-1 px-2">{t('simulator.unit')}</th>
                    <th className="py-1 px-2">{t('simulator.basis')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {assumptions.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-1 px-2 font-medium text-slate-800">{item.parameter}</td>
                      <td className="py-1 px-2 font-mono text-emerald-700 font-bold">{item.value}</td>
                      <td className="py-1 px-2 text-slate-600">{item.unit}</td>
                      <td className="py-1 px-2 text-slate-500">{item.basis}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
