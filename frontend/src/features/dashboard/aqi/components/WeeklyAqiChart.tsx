import React, { useState } from 'react';
import { useI18n } from '@/context/I18nContext';
import { translateAqiCategory } from '@/i18n/helpers';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { WeeklyAqiPoint } from '@/shared/types';
import { TrendingUp, Clock } from 'lucide-react';

interface WeeklyAqiChartProps {
  data: WeeklyAqiPoint[];
  dataSource?: string;
}

export const WeeklyAqiChart: React.FC<WeeklyAqiChartProps> = ({
  data,
  dataSource = 'Open-Meteo Air Quality API',
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'history' | 'forecast'>('all');
  const [showTableView, setShowTableView] = useState(false);
  const { t } = useI18n();

  // Filter points according to user toggle
  const filteredData = data.filter((item) => {
    if (filterMode === 'history') return !item.isForecast;
    if (filterMode === 'forecast') return item.isForecast;
    return true;
  });

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-sm transition-all">
      {/* Header with Title and Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between pb-4 border-b border-slate-100 mb-6 gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">
              {t('chart.title')}
            </h3>
            <p className="text-xs text-slate-500">
              {t('chart.subtitle')}
            </p>
          </div>
        </div>

        {/* Timeline Filter Toggle & Accessible Table View Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTableView(!showTableView)}
            aria-expanded={showTableView}
            aria-controls="aqi-timeline-table"
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer shadow-2xs"
          >
            {showTableView ? t('chart.showChart') : t('chart.tableView')}
          </button>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              {t('chart.allTimeline')}
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('history')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterMode === 'history'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              {t('chart.recentPast')}
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('forecast')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                filterMode === 'forecast'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              {t('chart.upcomingForecast')}
            </button>
          </div>
        </div>
      </div>

      {/* Table View Mode */}
      {showTableView ? (
        <div className="w-full h-72 overflow-y-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">{t('chart.title')}</caption>
            <thead className="bg-slate-50 text-slate-700 uppercase font-semibold text-[11px] sticky top-0 border-b border-slate-200">
              <tr>
                <th scope="col" className="px-4 py-2.5">{t('chart.timeDay')}</th>
                <th scope="col" className="px-4 py-2.5">{t('chart.usAqi')}</th>
                <th scope="col" className="px-4 py-2.5">{t('chart.category')}</th>
                <th scope="col" className="px-4 py-2.5">PM2.5 (µg/m³)</th>
                <th scope="col" className="px-4 py-2.5">PM10 (µg/m³)</th>
                <th scope="col" className="px-4 py-2.5">{t('chart.dataType')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredData.map((pt, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80">
                  <th scope="row" className="px-4 py-2 font-medium">{pt.time || pt.day}</th>
                  <td className="px-4 py-2 font-bold text-emerald-700">{pt.aqi}</td>
                  <td className="px-4 py-2">{translateAqiCategory(pt.category, t)}</td>
                  <td className="px-4 py-2">{pt.pm25.toFixed(1)}</td>
                  <td className="px-4 py-2">{pt.pm10.toFixed(1)}</td>
                  <td className="px-4 py-2 text-[11px] text-slate-500">
                    {pt.isForecast ? t('chart.forecast') : t('chart.measurement')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Chart Container */
        <div className="w-full h-72">
          {filteredData.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
              <Clock className="w-6 h-6 mb-2 text-slate-300" />
              <span>{t('chart.noPoints')}</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={filteredData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="aqiAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.05} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />

                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />

                <YAxis
                  domain={[0, 'auto']}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />

                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const point = payload[0].payload as WeeklyAqiPoint;
                      return (
                        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-800 text-xs space-y-1.5 min-w-[160px]">
                          <div className="flex items-center justify-between gap-4 font-bold text-slate-200">
                            <span>{point.time || point.day}</span>
                            <span className="text-amber-400 font-extrabold">{point.aqi} US AQI</span>
                          </div>
                          <div className="text-slate-400">{translateAqiCategory(point.category, t)}</div>
                          <div className="pt-1.5 border-t border-slate-800 flex justify-between gap-3 text-[11px] text-slate-300">
                            <span>PM2.5: {point.pm25.toFixed(1)} µg/m³</span>
                            <span>PM10: {point.pm10.toFixed(1)} µg/m³</span>
                          </div>
                          <div className="text-[10px] pt-1 border-t border-slate-800/60 font-medium">
                            {point.isForecast ? (
                              <span className="text-sky-400">• {t('chart.forecast')}</span>
                            ) : (
                              <span className="text-emerald-400">• {t('chart.measurement')}</span>
                            )}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />

                {/* Threshold Reference Lines for US AQI */}
                <ReferenceLine
                  y={100}
                  stroke="#F59E0B"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Moderate (100)',
                    fill: '#D97706',
                    fontSize: 10,
                    position: 'right',
                  }}
                />
                <ReferenceLine
                  y={150}
                  stroke="#EA580C"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Unhealthy (150)',
                    fill: '#EA580C',
                    fontSize: 10,
                    position: 'right',
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="aqi"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#aqiAreaGradient)"
                  activeDot={{ r: 5, fill: '#0284C7', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {/* Screen Reader Table accessible fallback */}
      <div className="sr-only" id="aqi-timeline-table">
        <table>
          <caption>Air Quality Timeline Telemetry</caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">AQI</th>
              <th scope="col">Category</th>
              <th scope="col">PM2.5</th>
              <th scope="col">PM10</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((pt, idx) => (
              <tr key={idx}>
                <th scope="row">{pt.time || pt.day}</th>
                <td>{pt.aqi}</td>
                <td>{pt.category}</td>
                <td>{pt.pm25}</td>
                <td>{pt.pm10}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend & Transparent Attribution */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-1 bg-sky-500 rounded-sm"></span>
            {t('chart.legendMeasured')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t-2 border-amber-500 border-dashed"></span>
            {t('chart.legendForecast')}
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          {t('chart.source')}: {dataSource} (Copernicus / CAMS)
        </span>
      </div>
    </div>
  );
};
