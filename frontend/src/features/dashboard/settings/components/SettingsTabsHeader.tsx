import React from 'react';
import { User, Users, Briefcase, Leaf, CheckCircle2, AlertCircle } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface SettingsTabsHeaderProps {
  activeTab: 'profile' | 'household' | 'lifestyle' | 'environmental';
  setActiveTab: (tab: 'profile' | 'household' | 'lifestyle' | 'environmental') => void;
  successMessage: string | null;
  errorMessage: string | null;
}

const TABS = [
  { id: 'profile' as const, labelKey: 'settings.tabProfile', icon: User },
  { id: 'household' as const, labelKey: 'settings.tabHousehold', icon: Users },
  { id: 'lifestyle' as const, labelKey: 'settings.tabLifestyle', icon: Briefcase },
  { id: 'environmental' as const, labelKey: 'settings.tabEnv', icon: Leaf },
];

export const SettingsTabsHeader: React.FC<SettingsTabsHeaderProps> = ({
  activeTab,
  setActiveTab,
  successMessage,
  errorMessage,
}) => {
  const { t } = useI18n();

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">{t('settings.title')}</h1>
        <p className="text-xs text-slate-500 mt-1">
          {t('settings.subtitle')}
        </p>

        <div className="flex items-center gap-2 mt-6 border-b border-slate-100 overflow-x-auto pb-px">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-emerald-600 text-emerald-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t(tab.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 shadow-sm animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shadow-sm animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </>
  );
};
