import React from 'react';
import { Thermometer, Droplets, Wind, Compass, Sun, Cloud, CloudRain, CloudLightning, CloudFog, Snowflake } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { getLocaleTag } from '@/i18n/helpers';

interface WeatherCardProps {
  temperature?: number | null;
  apparentTemperature?: number | null;
  humidity?: number | null;
  windSpeed?: number | null;
  windDirection?: number | null;
  windCompass?: string | null;
  weatherDescription?: string | null;
  recordedAt?: string;
  dataSource?: string;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  temperature,
  apparentTemperature,
  humidity,
  windSpeed,
  windCompass,
  weatherDescription,
  recordedAt,
  dataSource = 'Open-Meteo Weather Forecast API',
}) => {
  const getWeatherIcon = (desc?: string | null) => {
    const text = (desc || '').toLowerCase();
    if (text.includes('clear') || text.includes('sun')) {
      return <Sun className="w-6 h-6 text-amber-500" />;
    }
    if (text.includes('rain') || text.includes('drizzle') || text.includes('shower')) {
      return <CloudRain className="w-6 h-6 text-sky-500" />;
    }
    if (text.includes('thunder')) {
      return <CloudLightning className="w-6 h-6 text-purple-500" />;
    }
    if (text.includes('fog')) {
      return <CloudFog className="w-6 h-6 text-slate-400" />;
    }
    if (text.includes('snow')) {
      return <Snowflake className="w-6 h-6 text-sky-300" />;
    }
    return <Cloud className="w-6 h-6 text-slate-400" />;
  };

  const { language, t } = useI18n();
  const formattedTime = recordedAt
    ? new Date(recordedAt).toLocaleTimeString(getLocaleTag(language), { hour: '2-digit', minute: '2-digit' })
    : t('weather.live');

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-sm transition-all">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
            {getWeatherIcon(weatherDescription)}
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {t('weather.title')}
            </h3>
            <p className="text-xs text-slate-500">
              {t('weather.subtitle')}
            </p>
          </div>
        </div>

        <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
          {t('weather.updated', { time: formattedTime })}
        </span>
      </div>

      {/* Grid of Weather Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Temperature */}
        <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
            <Thermometer className="w-4 h-4 text-rose-500" />
            <span className="font-medium">{t('weather.temperature')}</span>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {temperature !== undefined && temperature !== null ? `${temperature}°C` : 'N/A'}
          </div>
          {apparentTemperature !== undefined && apparentTemperature !== null && (
            <div className="text-[11px] text-slate-400 mt-1">
              {t('weather.feelsLike', { temp: apparentTemperature })}
            </div>
          )}
        </div>

        {/* Humidity */}
        <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
            <Droplets className="w-4 h-4 text-sky-500" />
            <span className="font-medium">{t('weather.humidity')}</span>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {humidity !== undefined && humidity !== null ? `${humidity}%` : 'N/A'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {humidity && humidity > 70 ? t('weather.highMoisture') : t('weather.optimalRange')}
          </div>
        </div>

        {/* Wind Speed & Dispersion */}
        <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
            <Wind className="w-4 h-4 text-teal-600" />
            <span className="font-medium">{t('weather.windSpeed')}</span>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {windSpeed !== undefined && windSpeed !== null ? `${windSpeed} km/h` : 'N/A'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {windSpeed && windSpeed < 6 ? t('weather.calmStagnant') : t('weather.activeVentilation')}
          </div>
        </div>

        {/* Wind Direction & Sky */}
        <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100">
          <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-1">
            <Compass className="w-4 h-4 text-indigo-500" />
            <span className="font-medium">{t('weather.windVector')}</span>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {windCompass || 'N/A'}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1 truncate">
            {weatherDescription || t('weather.clearSky')}
          </div>
        </div>
      </div>

      {/* Attribution & DataSource Footer */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-2">
        <span>{t('weather.provider')}: {dataSource}</span>
        <span>{t('weather.attribution')}</span>
      </div>
    </div>
  );
};
