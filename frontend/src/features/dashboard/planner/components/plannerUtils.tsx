import React from 'react';
import { Bike, Home, Activity, Wind, Heart, Sparkles, Sunrise, Sun, Moon } from 'lucide-react';
import { TranslateFn } from '@/i18n/helpers';

export type ActionSlot = 'morning' | 'afternoon' | 'evening';

const fallbackT: TranslateFn = (_key, def) => (typeof def === 'string' ? def : _key);

export const getCategoryMeta = (category?: string, t: TranslateFn = fallbackT) => {
  const cat = (category || '').toLowerCase();
  if (cat.includes('commute') || cat.includes('transit')) {
    return {
      icon: Bike,
      label: t('planner.catCommute', 'Commute & Travel'),
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    };
  }
  if (cat.includes('indoor')) {
    return {
      icon: Home,
      label: t('planner.catIndoor', 'Indoor Air Care'),
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  if (cat.includes('window') || cat.includes('ventilat')) {
    return {
      icon: Wind,
      label: t('planner.catWindow', 'Ventilation Window'),
      badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    };
  }
  if (cat.includes('outdoor')) {
    return {
      icon: Activity,
      label: t('planner.catOutdoor', 'Outdoor Exposure'),
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    };
  }
  if (cat.includes('health') || cat.includes('protect')) {
    return {
      icon: Heart,
      label: t('planner.catHealth', 'Health & Protection'),
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  return {
    icon: Sparkles,
    label: t('planner.catLifestyle', 'Lifestyle Action'),
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  };
};

export const getPriorityBadge = (priority?: string, t: TranslateFn = fallbackT): React.ReactNode => {
  const p = (priority || '').toLowerCase();
  if (p === 'urgent' || p === 'high') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
        {t('planner.prioHigh', 'High Priority')}
      </span>
    );
  }
  if (p === 'recommended' || p === 'medium') {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
        {t('planner.prioRecommended', 'Recommended')}
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-normal bg-slate-100 text-slate-700 border border-slate-300">
      {t('planner.prioOptional', 'Optional')}
    </span>
  );
};

export const getSlotMeta = (slot: ActionSlot, t: TranslateFn = fallbackT) => {
  switch (slot) {
    case 'morning':
      return {
        title: t('planner.morningTitle', 'Morning Routine'),
        timeRange: '6:00 AM – 11:00 AM',
        focus: t('planner.morningFocus', 'Peak pollution window: prioritize indoor workouts and transit protection'),
        icon: Sunrise,
        headerColor: 'text-amber-700',
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-200',
      };
    case 'afternoon':
      return {
        title: t('planner.afternoonTitle', 'Afternoon Strategy'),
        timeRange: '11:00 AM – 4:00 PM',
        focus: t('planner.afternoonFocus', 'Thermal mixing window: optimum time for safe brief errands'),
        icon: Sun,
        headerColor: 'text-orange-700',
        bgColor: 'bg-orange-50',
        borderColor: 'border-orange-200',
      };
    case 'evening':
    default:
      return {
        title: t('planner.eveningTitle', 'Evening & Night Preparation'),
        timeRange: '4:00 PM – 10:00 PM',
        focus: t('planner.eveningFocus', 'Nocturnal inversion: seal windows and configure bedroom filtration'),
        icon: Moon,
        headerColor: 'text-indigo-700',
        bgColor: 'bg-indigo-50',
        borderColor: 'border-indigo-200',
      };
  }
};
