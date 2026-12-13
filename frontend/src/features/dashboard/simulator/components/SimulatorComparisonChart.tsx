import React from 'react';
import { TrendingDown } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface ChartRow {
  category: string;
  Baseline: number;
  Simulated: number;
}

interface SimulatorComparisonChartProps {
  chartData: ChartRow[];
  baselineDisplayName: string;
  targetDisplayName: string;
}

export const SimulatorComparisonChart: React.FC<SimulatorComparisonChartProps> = ({
  chartData,
  baselineDisplayName,
  targetDisplayName,
}) => {
  const { t } = useI18n();
  return (
    <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-emerald-600" />
          {t('simulator.chartTitle')}
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          {t('simulator.chartSub')}
        </p>
      </div>

      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
            <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} />
            <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#ffffff',
                borderColor: '#e2e8f0',
                borderRadius: '12px',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
            <Bar dataKey="Baseline" name={t('simulator.baseline')} fill="#f59e0b" radius={[6, 6, 0, 0]} />
            <Bar dataKey="Simulated" name={t('simulator.simulated')} fill="#10b981" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="sr-only">
        <table>
          <caption>{t('simulator.chartTitle')} — {t('chart.tableView')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('simulator.param')}</th>
              <th scope="col">{t('simulator.baseline')}</th>
              <th scope="col">{t('simulator.simulated')}</th>
            </tr>
          </thead>
          <tbody>
            {chartData.map((row, idx) => (
              <tr key={idx}>
                <th scope="row">{row.category}</th>
                <td>{row.Baseline}</td>
                <td>{row.Simulated}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        <span>{t('simulator.baseline')}: {baselineDisplayName}</span>
        <span>{t('simulator.simulated')}: {targetDisplayName}</span>
      </div>
    </div>
  );
};
