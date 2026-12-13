import React from 'react';
import { useI18n, SupportedLanguage } from '@/context/I18nContext';
import { Languages } from 'lucide-react';

interface LanguageSwitcherProps {
  className?: string;
  variant?: 'compact' | 'full';
}

const LANGUAGES: { code: SupportedLanguage; label: string; native: string }[] = [
  { code: 'en', label: 'EN', native: 'English' },
  { code: 'hi', label: 'HI', native: 'हिंदी' },
  { code: 'gu', label: 'GU', native: 'ગુજરાતી' },
];

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  className = '',
  variant = 'compact',
}) => {
  const { language, setLanguage } = useI18n();

  return (
    <div
      className={`inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80 ${className}`}
      role="group"
      aria-label="Language selection"
    >
      <Languages className="w-3.5 h-3.5 text-slate-500 ml-1 mr-0.5" aria-hidden="true" />
      {LANGUAGES.map((lang) => {
        const isActive = language === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => setLanguage(lang.code)}
            aria-pressed={isActive}
            aria-label={`Switch to ${lang.native}`}
            className={`px-2 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              isActive
                ? 'bg-white text-emerald-700 shadow-xs font-bold border border-emerald-100'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            {variant === 'full' ? lang.native : lang.label}
          </button>
        );
      })}
    </div>
  );
};
