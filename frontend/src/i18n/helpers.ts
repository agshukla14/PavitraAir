import { SupportedLanguage } from '@/context/I18nContext';
import { AqiCategory, CategoryMeta } from '@/shared/types';
import { AQI_CATEGORY_META } from '@/shared/utils/aqi';

export type TranslateFn = (
  key: string,
  defaultValueOrParams?: string | Record<string, string | number>,
  params?: Record<string, string | number>
) => string;

const AQI_KEY_MAP: Record<string, string> = {
  Good: 'good',
  Moderate: 'moderate',
  'Unhealthy for Sensitive Groups': 'sensitive',
  Unhealthy: 'unhealthy',
  'Very Unhealthy': 'veryUnhealthy',
  Hazardous: 'hazardous',
  'Data Unavailable': 'dataUnavailable',
};

const AQI_META_KEY_MAP: Record<string, string> = {
  Good: 'good',
  Moderate: 'moderate',
  'Unhealthy for Sensitive Groups': 'sensitive',
  Unhealthy: 'unhealthy',
  'Very Unhealthy': 'veryUnhealthy',
  Hazardous: 'hazardous',
  'Data Unavailable': 'unavailable',
};

export function getLocaleTag(lang: SupportedLanguage): string {
  if (lang === 'hi') return 'hi-IN';
  if (lang === 'gu') return 'gu-IN';
  return 'en-US';
}

export function translateAqiCategory(category: string | undefined, t: TranslateFn): string {
  if (!category) return '';
  const keySuffix = AQI_KEY_MAP[category];
  return keySuffix ? t(`aqi.${keySuffix}`, category) : category;
}

export function getTranslatedAqiMeta(category: AqiCategory, t: TranslateFn): CategoryMeta {
  const base = AQI_CATEGORY_META[category] || AQI_CATEGORY_META.Moderate;
  const metaKey = AQI_META_KEY_MAP[base.category] || 'moderate';
  return {
    ...base,
    category: translateAqiCategory(base.category, t) as AqiCategory,
    alert: t(`aqiMeta.${metaKey}.alert`, base.alert),
    health_message: t(`aqiMeta.${metaKey}.health`, base.health_message),
    action_advice: t(`aqiMeta.${metaKey}.action`, base.action_advice),
  };
}

export function translateModeKey(modeKey: string | undefined, t: TranslateFn, fallback?: string): string {
  if (!modeKey) return fallback || '';
  const normalized = modeKey.toLowerCase().trim();
  const translated = t(`mode.${normalized}`, fallback || modeKey.replace(/_/g, ' '));
  return translated;
}
