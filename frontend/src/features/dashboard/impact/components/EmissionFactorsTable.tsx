import React from 'react';
import { ShieldAlert, Info, ChevronDown, ChevronUp } from 'lucide-react';
import { EmissionFactorItem } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import { translateModeKey } from '@/i18n/helpers';

interface EmissionFactorsTableProps {
  scientificDistinctionNote: string;
  methodologyDisclosure: string;
  factors: EmissionFactorItem[];
  showMethodology: boolean;
  onToggleMethodology: () => void;
}

export const EmissionFactorsTable: React.FC<EmissionFactorsTableProps> = ({
  scientificDistinctionNote,
  methodologyDisclosure,
  factors,
  showMethodology,
  onToggleMethodology,
}) => {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-300 text-xs text-amber-900 space-y-2">
        <div className="flex items-center gap-2 font-bold text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{t('impact.distinctionTitle')}</span>
        </div>
        <p className="text-[11px] text-amber-800 leading-relaxed">
          {scientificDistinctionNote}
        </p>
      </div>

      <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
        <button
          onClick={onToggleMethodology}
          className="w-full flex items-center justify-between text-left text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-emerald-600" />
            <span>{t('impact.methodologyTitle')}</span>
          </div>
          {showMethodology ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </button>

        {showMethodology && (
          <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-3 animate-in fade-in">
            <p className="text-[11px] leading-relaxed text-slate-500">
              {methodologyDisclosure}
            </p>

            {factors.length > 0 && (
              <div className="overflow-x-auto mt-2">
                <table className="w-full text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-300 text-slate-700 font-semibold">
                      <th className="py-1 px-2">{t('impact.colMode')}</th>
                      <th className="py-1 px-2">{t('impact.colKg')}</th>
                      <th className="py-1 px-2">{t('impact.colG')}</th>
                      <th className="py-1 px-2">{t('impact.colBasis')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {factors.map((f) => (
                      <tr key={f.mode_key}>
                        <td className="py-1 px-2 font-medium text-slate-800">{translateModeKey(f.mode_key, t, f.display_name)}</td>
                        <td className="py-1 px-2 font-mono text-emerald-700">
                          {f.factor_kg_co2_per_km.toFixed(3)}
                        </td>
                        <td className="py-1 px-2 font-mono">
                          {(f.factor_kg_co2_per_km * 1000).toFixed(0)} g
                        </td>
                        <td className="py-1 px-2 text-slate-500">{f.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
