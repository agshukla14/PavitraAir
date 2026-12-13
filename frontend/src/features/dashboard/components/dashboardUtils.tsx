import React from 'react';
import { LocationItem, WeeklyAqiPoint, HourlyForecastPoint } from '@/shared/types';

export const DEFAULT_LOCATION: LocationItem = {
  name: 'New Delhi',
  state: 'Delhi',
  country: 'India',
  country_code: 'IN',
  latitude: 28.6139,
  longitude: 77.209,
  display_name: 'New Delhi, Delhi, India',
};

export const ModuleLoadingSkeleton: React.FC = () => (
  <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading module content">
    <div className="h-28 bg-white rounded-3xl border border-slate-200/80 p-6 flex justify-between items-center shadow-xs">
      <div className="space-y-3">
        <div className="h-6 w-60 bg-slate-200 rounded-lg" />
        <div className="h-4 w-96 bg-slate-100 rounded-lg" />
      </div>
      <div className="h-10 w-28 bg-slate-200 rounded-xl" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-2xs">
          <div className="h-4 w-28 bg-slate-200 rounded" />
          <div className="h-7 w-20 bg-slate-300 rounded" />
        </div>
      ))}
    </div>
    <div className="h-72 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs" />
  </div>
);

export function buildTimelinePoints(
  pastItems?: HourlyForecastPoint[],
  fcItems?: HourlyForecastPoint[]
): WeeklyAqiPoint[] {
  const points: WeeklyAqiPoint[] = [];

  if (pastItems) {
    for (let i = 0; i < pastItems.length; i += 3) {
      const item = pastItems[i];
      if (item.us_aqi !== null && item.us_aqi !== undefined) {
        const dateObj = new Date(item.time);
        points.push({
          day: `${dateObj.toLocaleDateString('en-US', { weekday: 'short' })} ${dateObj.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true })}`,
          time: item.time,
          aqi: item.us_aqi,
          pm25: item.pm25 || 0,
          pm10: item.pm10 || 0,
          category: item.category || 'Moderate',
          isForecast: false,
        });
      }
    }
  }

  if (fcItems) {
    for (let i = 0; i < fcItems.length; i += 3) {
      const item = fcItems[i];
      if (item.us_aqi !== null && item.us_aqi !== undefined) {
        const dateObj = new Date(item.time);
        points.push({
          day: `${dateObj.toLocaleDateString('en-US', { weekday: 'short' })} ${dateObj.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true })}`,
          time: item.time,
          aqi: item.us_aqi,
          pm25: item.pm25 || 0,
          pm10: item.pm10 || 0,
          category: item.category || 'Moderate',
          isForecast: true,
        });
      }
    }
  }

  return points;
}
