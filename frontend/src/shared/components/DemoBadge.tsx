import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface DemoBadgeProps {
  label?: string;
  size?: 'sm' | 'md';
  variant?: 'amber' | 'neutral' | 'emerald';
  className?: string;
  showTooltip?: boolean;
}

export const DemoBadge: React.FC<DemoBadgeProps> = ({
  label,
  size = 'sm',
  variant = 'amber',
  className = '',
}) => {
  const { t } = useI18n();
  const displayLabel = label ?? t('demo.label');
  const colorMap = {
    amber: 'bg-amber-50 text-amber-800 border-amber-300 ring-1 ring-amber-400/20',
    neutral: 'bg-slate-100 text-slate-700 border-slate-300 ring-1 ring-slate-400/10',
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-400/20',
  };

  const sizeMap = {
    sm: 'text-xs px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-3 py-1 gap-2 font-medium',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border shadow-2xs font-medium tracking-wide ${colorMap[variant]} ${sizeMap[size]} ${className}`}
      title={t('demo.tooltip')}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
      <span>{displayLabel}</span>
      <span className="text-[10px] opacity-75 font-normal border-l border-amber-300/80 pl-1.5 ml-0.5">
        {t('demo.mode')}
      </span>
    </span>
  );
};
