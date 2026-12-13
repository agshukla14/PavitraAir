import React from 'react';
import { Bot, Sparkles, Compass, RotateCcw } from 'lucide-react';
import { LocationItem, AirQualityData, WeatherData } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import { translateAqiCategory } from '@/i18n/helpers';

interface ChatHeaderProps {
  location: LocationItem;
  airQuality?: AirQualityData | null;
  weather?: WeatherData | null;
  language: 'en' | 'hi' | 'gu';
  onLanguageChange: (lang: 'en' | 'hi' | 'gu') => void;
  onClearHistory: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  location,
  airQuality,
  weather,
  language,
  onLanguageChange,
  onClearHistory,
}) => {
  const { t } = useI18n();
  return (
    <div className="p-4 sm:p-5 border-b border-slate-200/80 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-xs shrink-0">
          <Bot className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              {t('chat.headerTitle')}
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              <Sparkles className="w-2.5 h-2.5 text-emerald-600 animate-pulse" />
              <span>GenAI</span>
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {t('chat.headerSub')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 self-start sm:self-auto">
        <div className="p-2 rounded-xl bg-white border border-slate-200 shadow-2xs text-[11px] flex items-center gap-2 text-slate-600">
          <Compass className="w-3.5 h-3.5 text-emerald-600" />
          <span className="font-semibold text-slate-800">{location.name}</span>
          <span className="text-slate-300">•</span>
          <span>
            US AQI: <strong className="text-emerald-700">{airQuality?.aqi ?? t('weather.live')}</strong>
          </span>
          {airQuality?.category && (
            <>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500">{translateAqiCategory(airQuality.category, t)}</span>
            </>
          )}
          {weather?.temperature !== undefined && weather?.temperature !== null && (
            <>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500">{weather.temperature}°C</span>
            </>
          )}
        </div>

        <div className="flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200 text-xs shadow-2xs">
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
              language === 'en'
                ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="English"
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('hi')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
              language === 'hi'
                ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="हिंदी (Hindi)"
          >
            हिंदी
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('gu')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
              language === 'gu'
                ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="ગુજરાતી (Gujarati)"
          >
            ગુજરાતી
          </button>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white border border-transparent hover:border-slate-200 transition-all cursor-pointer"
          title={t('chat.clearChat')}
          aria-label={t('chat.clearChat')}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
