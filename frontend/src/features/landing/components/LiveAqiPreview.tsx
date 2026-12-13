import React, { useState, useEffect } from 'react';
import { api } from '@/api';
import { MapPin, Wind, ChevronDown, Loader2 } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { translateAqiCategory } from '@/i18n/helpers';

interface CityCoord {
  name: string;
  latitude: number;
  longitude: number;
}

const PREVIEW_CITIES: CityCoord[] = [
  { name: 'New Delhi', latitude: 28.6139, longitude: 77.2090 },
  { name: 'Mumbai', latitude: 19.0760, longitude: 72.8777 },
  { name: 'Bengaluru', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Kolkata', latitude: 22.5726, longitude: 88.3639 },
  { name: 'Hyderabad', latitude: 17.3850, longitude: 78.4867 },
  { name: 'Ahmedabad', latitude: 23.0225, longitude: 72.5714 },
];

export const LiveAqiPreview: React.FC = () => {
  const { t } = useI18n();
  const [selectedCity, setSelectedCity] = useState<CityCoord>(PREVIEW_CITIES[0]);
  const [aqi, setAqi] = useState<number>(166);
  const [category, setCategory] = useState<string>('Unhealthy');
  const [pm25, setPm25] = useState<number>(75.4);
  const [temp, setTemp] = useState<number>(20.5);
  const [humidity, setHumidity] = useState<number>(55);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLive, setIsLive] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const fetchCityAqi = async () => {
      setIsLoading(true);
      try {
        const res = await api.getCurrentAirQuality({
          latitude: selectedCity.latitude,
          longitude: selectedCity.longitude,
          location: selectedCity.name,
        });
        if (isMounted && res.data) {
          setAqi(res.data.aqi ?? 166);
          setCategory(res.data.category ?? 'Unhealthy');
          if (res.data.pm25 !== null && res.data.pm25 !== undefined) {
            setPm25(res.data.pm25);
          }
          if (res.data.temperature !== null && res.data.temperature !== undefined) {
            setTemp(res.data.temperature);
          }
          if (res.data.humidity !== null && res.data.humidity !== undefined) {
            setHumidity(res.data.humidity);
          }
          setIsLive(true);
        }
      } catch {
        // Fallback gracefully without breaking UI
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchCityAqi();
    return () => {
      isMounted = false;
    };
  }, [selectedCity]);

  return (
    <div className="bg-white/95 backdrop-blur-md rounded-2xl p-5 border border-slate-200/90 shadow-card hover:shadow-lg transition-all max-w-md w-full">
      {/* Top Location Selector and Live Status */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2">
        <div className="flex items-center gap-1.5 text-slate-700">
          <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="relative inline-block text-left">
            <select
              value={selectedCity.name}
              aria-label="Select city for live air quality preview"
              onChange={(e) => {
                const found = PREVIEW_CITIES.find((c) => c.name === e.target.value);
                if (found) setSelectedCity(found);
              }}
              className="bg-transparent text-xs font-bold text-slate-800 pr-5 py-1 focus:outline-none cursor-pointer appearance-none"
            >
              {PREVIEW_CITIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{isLive ? t('landing.previewLive') : t('landing.previewFeed')}</span>
        </span>
      </div>

      {/* Hero Metric */}
      <div className="py-4 flex items-center justify-between">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
              {isLoading ? <Loader2 className="w-8 h-8 animate-spin text-emerald-600 inline" /> : aqi}
            </span>
            <span className="text-xs font-bold text-slate-600">{t('chart.usAqi')}</span>
          </div>
          <span className="inline-block mt-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-900 border border-orange-200">
            {translateAqiCategory(category, t)}
          </span>
        </div>

        {/* Ambient Visual Wave */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-sky-500/10 to-emerald-600/20 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
          <Wind className="w-8 h-8 animate-pulse-subtle" />
        </div>
      </div>

      {/* Mini metric pills */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
        <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] text-slate-600 block font-semibold">PM 2.5</span>
          <span className="text-xs font-bold text-slate-900">{typeof pm25 === 'number' ? pm25.toFixed(1) : '75.4'} µg/m³</span>
        </div>
        <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] text-slate-600 block font-semibold">{t('landing.tempShort')}</span>
          <span className="text-xs font-bold text-slate-900">{typeof temp === 'number' ? temp.toFixed(1) : '20.5'}°C</span>
        </div>
        <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] text-slate-600 block font-semibold">{t('landing.humidityShort')}</span>
          <span className="text-xs font-bold text-slate-900">{Math.round(humidity)}%</span>
        </div>
      </div>

      <div className="mt-3 text-[10px] text-slate-600 text-center flex items-center justify-center gap-1">
        <span>{t('landing.previewAttribution')}</span>
      </div>
    </div>
  );
};
