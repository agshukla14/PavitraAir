import React from 'react';
import { MapPin, Search, Loader2, Save } from 'lucide-react';
import { LocationItem } from '@/shared/types';
import { useI18n } from '@/context/I18nContext';

interface ProfileSettingsTabProps {
  fullName: string;
  setFullName: (name: string) => void;
  email: string;
  ageGroup: string;
  setAgeGroup: (group: string) => void;
  ageGroups: string[];
  householdSize: number;
  setHouseholdSize: (size: number) => void;
  city: string;
  state: string;
  country: string;
  latitude?: number;
  longitude?: number;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: LocationItem[];
  isSearching: boolean;
  onSelectLocation: (loc: LocationItem) => void;
  isSaving: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const ProfileSettingsTab: React.FC<ProfileSettingsTabProps> = ({
  fullName,
  setFullName,
  email,
  ageGroup,
  setAgeGroup,
  ageGroups,
  householdSize,
  setHouseholdSize,
  city,
  state,
  country,
  latitude,
  longitude,
  searchQuery,
  setSearchQuery,
  searchResults,
  isSearching,
  onSelectLocation,
  isSaving,
  onSubmit,
}) => {
  const { t } = useI18n();

  return (
    <form onSubmit={onSubmit} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="settings-fullname" className="block text-xs font-semibold text-slate-700 mb-1">
            {t('settings.fullName')}
          </label>
          <input
            id="settings-fullname"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="settings-email" className="block text-xs font-semibold text-slate-700 mb-1">
            {t('settings.emailId')}
          </label>
          <input
            id="settings-email"
            type="email"
            value={email}
            disabled
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 text-xs cursor-not-allowed"
          />
        </div>

        <div>
          <label htmlFor="settings-agegroup" className="block text-xs font-semibold text-slate-700 mb-1">
            {t('settings.ageGroup')}
          </label>
          <select
            id="settings-agegroup"
            value={ageGroup}
            onChange={(e) => setAgeGroup(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          >
            {ageGroups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="settings-householdsize" className="block text-xs font-semibold text-slate-700 mb-1">
            {t('settings.householdSize')}
          </label>
          <input
            id="settings-householdsize"
            type="number"
            min="1"
            max="20"
            value={householdSize}
            onChange={(e) => setHouseholdSize(parseInt(e.target.value, 10) || 1)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <label htmlFor="settings-city-search" className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t('settings.primaryCity')}
        </label>
        <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs mb-3">
          <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold text-slate-800">{city}, {state}, {country}</span>
          <span className="text-slate-400">({latitude?.toFixed(4)}, {longitude?.toFixed(4)})</span>
        </div>

        <div className="relative">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              id="settings-city-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('settings.citySearchPlaceholder')}
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
            />
            {isSearching && <Loader2 className="w-4 h-4 animate-spin text-emerald-600 absolute right-3 top-2.5" />}
          </div>

          {searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-20 divide-y divide-slate-100 max-h-48 overflow-y-auto">
              {searchResults.map((loc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectLocation(loc)}
                  className="w-full px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-emerald-50 flex items-center justify-between"
                >
                  <span className="font-medium">{loc.display_name}</span>
                  <span className="text-[10px] text-slate-400">{loc.country}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>{isSaving ? t('settings.saving') : t('settings.saveProfile')}</span>
        </button>
      </div>
    </form>
  );
};
