import { AqiCategory, CategoryMeta } from '@/shared/types';

export const AQI_CATEGORY_META: Record<AqiCategory, CategoryMeta> = {
  Good: {
    category: 'Good',
    level: 1,
    color: '#059669',
    text_color: 'text-emerald-700',
    bg_color: 'bg-emerald-50',
    border_color: 'border-emerald-200',
    alert: 'Air quality is good.',
    health_message: 'Air quality is considered satisfactory, and air pollution poses little or no risk.',
    action_advice: 'An ideal day for outdoor physical activities and natural room ventilation.',
  },
  Moderate: {
    category: 'Moderate',
    level: 2,
    color: '#D97706',
    text_color: 'text-amber-700',
    bg_color: 'bg-amber-50',
    border_color: 'border-amber-200',
    alert: 'Sensitive individuals should monitor conditions.',
    health_message: 'Air quality is acceptable; however, unusually sensitive individuals may experience minor symptoms.',
    action_advice: 'Sensitive groups should consider reducing unusually prolonged or heavy outdoor exertion.',
  },
  'Unhealthy for Sensitive Groups': {
    category: 'Unhealthy for Sensitive Groups',
    level: 3,
    color: '#EA580C',
    text_color: 'text-orange-700',
    bg_color: 'bg-orange-50',
    border_color: 'border-orange-200',
    alert: 'Reduce prolonged outdoor exertion.',
    health_message: 'Members of sensitive groups (children, elderly, people with asthma) may experience health effects.',
    action_advice: 'Vulnerable groups should postpone intense outdoor workouts and utilize air purification indoors.',
  },
  Unhealthy: {
    category: 'Unhealthy',
    level: 4,
    color: '#DC2626',
    text_color: 'text-red-700',
    bg_color: 'bg-red-50',
    border_color: 'border-red-200',
    alert: 'Reduce outdoor exposure.',
    health_message: 'Everyone may begin to experience health effects; members of sensitive groups may experience more serious effects.',
    action_advice: 'Keep windows closed during early hours. Wear an N95 respirator if traveling in open transport.',
  },
  'Very Unhealthy': {
    category: 'Very Unhealthy',
    level: 5,
    color: '#7C3AED',
    text_color: 'text-purple-700',
    bg_color: 'bg-purple-50',
    border_color: 'border-purple-200',
    alert: 'Avoid unnecessary outdoor exertion.',
    health_message: 'Health alert: The risk of health effects is significantly increased for the entire population.',
    action_advice: 'Avoid outdoor physical activities. Maintain continuous HEPA indoor filtration.',
  },
  Hazardous: {
    category: 'Hazardous',
    level: 6,
    color: '#581C87',
    text_color: 'text-purple-950',
    bg_color: 'bg-purple-100',
    border_color: 'border-purple-300',
    alert: 'Follow local public health guidance and minimize exposure.',
    health_message: 'Health warning of emergency conditions. The entire population is likely to be affected.',
    action_advice: 'Stay indoors, seal exterior ventilation gaps, and avoid all non-essential outdoor travel.',
  },
  'Data Unavailable': {
    category: 'Data Unavailable',
    level: 0,
    color: '#94A3B8',
    text_color: 'text-slate-700',
    bg_color: 'bg-slate-100',
    border_color: 'border-slate-300',
    alert: 'Air quality index is currently unavailable.',
    health_message: 'Environmental monitoring data is missing or undergoing calibration.',
    action_advice: 'Please select an adjacent urban monitoring station.',
  },
};

export const getCategoryFromAqi = (aqi?: number | null): AqiCategory => {
  if (aqi === undefined || aqi === null) return 'Data Unavailable';
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
};
