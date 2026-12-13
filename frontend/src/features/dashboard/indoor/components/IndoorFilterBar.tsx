import React from 'react';
import { IndoorZone, IndoorGuidancePlan } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface IndoorFilterBarProps {
  plan: IndoorGuidancePlan | null;
  activeZoneFilter: 'all' | IndoorZone;
  setActiveZoneFilter: (zone: 'all' | IndoorZone) => void;
  zoneCounts: Record<string, number>;
}

const ZONE_TABS: Array<{ id: 'all' | IndoorZone; key: string }> = [
  { id: 'all', key: 'indoor.allZones' },
  { id: 'kitchen', key: 'indoor.kitchen' },
  { id: 'bedroom', key: 'indoor.bedroom' },
  { id: 'living_area', key: 'indoor.living' },
  { id: 'cleaning', key: 'indoor.cleaning' },
];

export const IndoorFilterBar: React.FC<IndoorFilterBarProps> = ({
  activeZoneFilter,
  setActiveZoneFilter,
  zoneCounts,
}) => {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {ZONE_TABS.map((tab) => {
        const count = zoneCounts[tab.id] ?? 0;
        const isActive = activeZoneFilter === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveZoneFilter(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
              isActive
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <span>{t(tab.key)}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                isActive ? 'bg-slate-800 text-emerald-300' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
};
