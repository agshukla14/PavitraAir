import React from 'react';
import { AirQualityData } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';
import { getLocaleTag, getTranslatedAqiMeta, translateAqiCategory } from '@/i18n/helpers';
import { Gauge, Clock, Info } from 'lucide-react';

interface AqiCardProps {
  data: AirQualityData;
}

export const AqiCard: React.FC<AqiCardProps> = ({ data }) => {
  const { language, t } = useI18n();
  const meta = getTranslatedAqiMeta(data.category, t);

  const formattedTime = data.recorded_at
    ? new Date(data.recorded_at).toLocaleTimeString(getLocaleTag(language), {
        hour: '2-digit',
        minute: '2-digit',
        month: 'short',
        day: 'numeric',
      })
    : t('aqi.recorded');

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-sm transition-all overflow-hidden relative">
      {/* Demo Mode Alert Banner */}
      {data.is_demo && (
        <div className="bg-gradient-to-r from-rose-600 to-amber-600 text-white px-6 py-2.5 text-xs font-semibold flex items-center justify-between shadow-xs">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-white animate-ping shrink-0"></span>
            {t('aqi.demoBanner')}
          </span>
          <span className="bg-black/25 text-white text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold shrink-0">
            {t('aqi.demoScenario')}
          </span>
        </div>
      )}

      {/* Top Banner with US AQI Label & Status Badges */}
      <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-slate-50/70 to-white">
        <div className="flex items-center gap-2">
          <Gauge className="w-5 h-5 text-emerald-600" />
          <h3 className="text-base font-bold text-slate-900">
            {t('aqi.realTimeTitle', { system: data.aqi_system || 'US AQI' })}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {/* Transparent Model Type Badge */}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{t('aqi.liveModelEstimate')}</span>
          </span>

          <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full hidden sm:inline">
            {t('aqi.usEpaStandard')}
          </span>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Main AQI Gauge Display */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-2xl bg-slate-50/80 border border-slate-100 text-center relative overflow-hidden">
            {/* Ambient subtle glow background */}
            <div
              className={`absolute -top-12 -right-12 w-36 h-36 rounded-full blur-2xl opacity-20`}
              style={{ backgroundColor: meta.color }}
            />

            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              {t('aqi.currentAqi')}
            </span>

            {/* Giant AQI Number */}
            <div className="flex items-baseline gap-1.5 my-1">
              <span className="text-6xl font-extrabold tracking-tight text-slate-900">
                {data.aqi}
              </span>
              <span className="text-xs font-bold text-slate-400 uppercase">US AQI</span>
            </div>

            {/* Category Pill */}
            <div
              className={`mt-2 px-3.5 py-1 rounded-full text-xs font-bold ${meta.bg_color} ${meta.text_color} border ${meta.border_color}`}
            >
              {translateAqiCategory(data.category, t)}
            </div>

            {/* Scale Visual Bar */}
            <div className="w-full mt-5">
              <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden flex">
                <div className="w-[16.6%] bg-emerald-500 h-full" title={t('aqi.good')}></div>
                <div className="w-[16.6%] bg-amber-400 h-full" title={t('aqi.moderate')}></div>
                <div className="w-[16.6%] bg-orange-500 h-full" title={t('aqi.sensitive')}></div>
                <div className="w-[16.6%] bg-red-500 h-full" title={t('aqi.unhealthy')}></div>
                <div className="w-[16.6%] bg-purple-600 h-full" title={t('aqi.veryUnhealthy')}></div>
                <div className="w-[16.6%] bg-purple-900 h-full" title={t('aqi.hazardous')}></div>
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-medium">
                <span>{t('aqi.scaleGood')}</span>
                <span>100</span>
                <span>200</span>
                <span>300+</span>
              </div>
            </div>

            {/* Indian National AQI (CPCB) Alongside Display */}
            {data.cpcb_aqi !== undefined && data.cpcb_aqi !== null && (
              <div className="mt-4 pt-3 border-t border-slate-200/80 w-full flex items-center justify-between px-1">
                <div className="text-left">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    {t('aqi.indianCpcbAqi')}
                  </div>
                  <div className="text-xs font-semibold text-slate-700">
                    {data.cpcb_meta?.category || t('aqi.standard')}
                  </div>
                </div>
                <div className="flex items-baseline gap-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs">
                  <span className="text-lg font-extrabold text-slate-900">{data.cpcb_aqi}</span>
                  <span className="text-[10px] font-bold text-slate-400">NAQI</span>
                </div>
              </div>
            )}
          </div>

          {/* Environmental Metrics Grid (Pollutants independently displayed) */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {/* PM2.5 */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-slate-200 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-semibold text-slate-700">PM 2.5</span>
                <span className="text-[10px] text-slate-400">{t('aqi.fineParticles')}</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {data.pm25 !== undefined && data.pm25 !== null ? data.pm25.toFixed(1) : 'N/A'}{' '}
                <span className="text-xs font-normal text-slate-500">µg/m³</span>
              </div>
              <div className="text-[11px] font-medium mt-1 text-slate-500">
                {data.pm25 > 35 ? (
                  <span className="text-orange-600">{t('aqi.aboveWho')}</span>
                ) : (
                  <span className="text-emerald-700">{t('aqi.normalRange')}</span>
                )}
              </div>
            </div>

            {/* PM10 */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-slate-200 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-semibold text-slate-700">PM 10</span>
                <span className="text-[10px] text-slate-400">{t('aqi.coarseDust')}</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {data.pm10 !== undefined && data.pm10 !== null ? data.pm10.toFixed(1) : 'N/A'}{' '}
                <span className="text-xs font-normal text-slate-500">µg/m³</span>
              </div>
              <div className="text-[11px] font-medium mt-1 text-slate-500">
                {data.pm10 > 50 ? (
                  <span className="text-amber-600">{t('aqi.elevatedDust')}</span>
                ) : (
                  <span className="text-emerald-700">{t('aqi.acceptable')}</span>
                )}
              </div>
            </div>

            {/* Carbon Monoxide (CO) */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-slate-200 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-semibold text-slate-700">CO</span>
                <span className="text-[10px] text-slate-400">{t('aqi.carbonMonoxide')}</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {data.co !== undefined && data.co !== null ? Math.round(data.co) : 'N/A'}{' '}
                <span className="text-xs font-normal text-slate-500">µg/m³</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{t('aqi.combustionTracer')}</div>
            </div>

            {/* Nitrogen Dioxide (NO2) */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-slate-200 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-semibold text-slate-700">NO₂</span>
                <span className="text-[10px] text-slate-400">{t('aqi.trafficExhaust')}</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {data.no2 !== undefined && data.no2 !== null ? data.no2.toFixed(1) : 'N/A'}{' '}
                <span className="text-xs font-normal text-slate-500">µg/m³</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{t('aqi.vehicleEmissions')}</div>
            </div>

            {/* Sulphur Dioxide (SO2) */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-slate-200 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-semibold text-slate-700">SO₂</span>
                <span className="text-[10px] text-slate-400">{t('aqi.sulfurDioxide')}</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {data.so2 !== undefined && data.so2 !== null ? data.so2.toFixed(1) : 'N/A'}{' '}
                <span className="text-xs font-normal text-slate-500">µg/m³</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{t('aqi.industrialSource')}</div>
            </div>

            {/* Ozone (O3) */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100 hover:border-slate-200 transition-colors">
              <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
                <span className="font-semibold text-slate-700">{t('aqi.ozoneLabel')} (O₃)</span>
                <span className="text-[10px] text-slate-400">{t('aqi.photochemicalSmog')}</span>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {data.ozone !== undefined && data.ozone !== null ? data.ozone.toFixed(1) : 'N/A'}{' '}
                <span className="text-xs font-normal text-slate-500">µg/m³</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{t('aqi.ozoneLabel')}</div>
            </div>
          </div>
        </div>

        {/* Important Standards Disclaimer & Attribution Footer */}
        <div className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-[11px] text-slate-500">
          <div className="flex items-start gap-2 bg-amber-50/70 border border-amber-200/80 p-3 rounded-xl text-amber-900">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-bold">{t('header.disclaimerTitle')}:</span> {t('header.disclaimerText')}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between text-slate-400 pt-1 gap-2">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>{t('aqi.updated')}: {formattedTime}</span>
            </div>
            <div>
              <span>{t('aqi.source')}: {data.data_source || 'Open-Meteo Air Quality API'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
