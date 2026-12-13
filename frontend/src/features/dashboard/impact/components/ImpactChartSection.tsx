import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Flame } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

export interface ModeChartItem {
  name: string;
  fullName: string;
  annualCo2: number;
  savings: number;
  isBaseline: boolean;
  factor: number;
  category: string;
}

interface ImpactChartSectionProps {
  chartData: ModeChartItem[];
  weeklyKm: number;
}

export const ImpactChartSection: React.FC<ImpactChartSectionProps> = ({
  chartData,
  weeklyKm,
}) => {
  const { t } = useI18n();
  return (
    <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Flame className="w-4 h-4 text-emerald-600" />
            {t('impact.chartTitle')}
          </h2>
          <span className="text-[11px] text-slate-500 font-medium">
            {t('impact.basedOn', { km: weeklyKm.toFixed(0) })}
          </span>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          {t('impact.chartSub')}
        </p>
      </div>

      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
            <XAxis
              dataKey="name"
              angle={-30}
              textAnchor="end"
              interval={0}
              tick={{ fontSize: 10, fill: '#64748b' }}
              height={45}
            />
            <YAxis tick={{ fontSize: 10, fill: '#64748b' }} unit=" kg" />
            <Tooltip
              formatter={(value: unknown, _name: unknown, item: { payload?: { isBaseline?: boolean } }) => [
                `${Number(value).toFixed(1)} ${t('simulator.kgYr')}`,
                item.payload?.isBaseline ? t('impact.currentBaseline') : t('impact.annualFootprint'),
              ]}
              labelFormatter={(_label, payload) => {
                if (payload && payload.length > 0) {
                  const p = payload[0].payload;
                  return `${p.fullName} (${(p.factor * 1000).toFixed(0)} g CO₂e/km)`;
                }
                return '';
              }}
              contentStyle={{
                backgroundColor: '#ffffff',
                borderColor: '#e2e8f0',
                borderRadius: '12px',
                fontSize: '12px',
              }}
            />
            <Bar dataKey="annualCo2" radius={[6, 6, 0, 0]}>
              {chartData.map((entry, index) => {
                let fillColor = '#10b981';
                if (entry.isBaseline) fillColor = '#f59e0b';
                else if (entry.category === 'private_motor') fillColor = '#94a3b8';
                else if (entry.category === 'public_transit') fillColor = '#06b6d4';
                return <Cell key={`cell-${index}`} fill={fillColor} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
