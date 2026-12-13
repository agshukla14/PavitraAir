import {
  Wind,
  Utensils,
  Bed,
  Users,
  Sparkles,
} from 'lucide-react';
import { IndoorZone } from '@/shared/types';

export const getZoneMeta = (zone: IndoorZone) => {
  switch (zone) {
    case 'living_area':
      return {
        icon: Users,
        label: 'Living Area',
        bgColor: 'bg-emerald-50 text-emerald-700',
        badgeBg: 'bg-emerald-100 text-emerald-800',
      };
    case 'bedroom':
      return {
        icon: Bed,
        label: 'Bedroom & Sleep Sanctuary',
        bgColor: 'bg-indigo-50 text-indigo-700',
        badgeBg: 'bg-indigo-100 text-indigo-800',
      };
    case 'kitchen':
      return {
        icon: Utensils,
        label: 'Kitchen & Cooking Zone',
        bgColor: 'bg-amber-50 text-amber-700',
        badgeBg: 'bg-amber-100 text-amber-800',
      };
    case 'cleaning':
      return {
        icon: Wind,
        label: 'Cleaning & Maintenance',
        bgColor: 'bg-teal-50 text-teal-700',
        badgeBg: 'bg-teal-100 text-teal-800',
      };
    default:
      return {
        icon: Sparkles,
        label: 'Whole-Home Air Hygiene',
        bgColor: 'bg-purple-50 text-purple-700',
        badgeBg: 'bg-purple-100 text-purple-800',
      };
  }
};

export const getUrgencyBadge = (priority: 'high' | 'medium' | 'low') => {
  switch (priority) {
    case 'high':
      return {
        label: 'High Priority',
        className: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
      };
    case 'medium':
      return {
        label: 'Recommended',
        className: 'bg-amber-100 text-amber-800 border-amber-300 font-medium',
      };
    case 'low':
      return {
        label: 'Routine',
        className: 'bg-slate-100 text-slate-700 border-slate-300 font-normal',
      };
  }
};
