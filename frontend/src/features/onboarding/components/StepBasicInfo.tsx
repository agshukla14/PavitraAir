import React from 'react';
import { MapPin, Search, Loader2 } from 'lucide-react';
import { LocationItem } from '@/shared/types';
import { AGE_GROUPS } from './constants';
import { useI18n } from '@/context/I18nContext';

interface StepBasicInfoProps {
  fullName: string;
  setFullName: (name: string) => void;
  ageGroup: string;
  setAgeGroup: (grp: string) => void;
  selectedLocation: LocationItem;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchResults: LocationItem[];
  isSearchingLocation: boolean;
  showLocationDropdown: boolean;
  onSelectLocation: (loc: LocationItem) => void;
  householdSize: number;
  setHouseholdSize: (size: number) => void;
}

export const StepBasicInfo: React.FC<StepBasicInfoProps> = ({
  fullName,
  setFullName,
  ageGroup,
  setAgeGroup,
  selectedLocation,
  searchQuery,
  setSearchQuery,
  searchResults,
  isSearchingLocation,
  showLocationDropdown,
  onSelectLocation,
  householdSize,
  setHouseholdSize,
}) => {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-100 pb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">{t('onboarding.stepCount', { step: '1' })}</span>
        <h2 className="text-xl font-bold text-slate-900 mt-0.5">{t('onboarding.basicTitle')}</h2>
        <p className="text-xs text-slate-500">{t('onboarding.basicSub')}</p>
      </div>

      <div>
        <label htmlFor="onboarding-fullname" className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t('settings.fullName')}
        </label>
        <input
          id="onboarding-fullname"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g. Aarav Sharma"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <div>
        <div className="block text-xs font-semibold text-slate-700 mb-1.5">{t('settings.ageGroup')}</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {AGE_GROUPS.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setAgeGroup(grp)}
              className={`py-2 px-3 rounded-xl border text-xs font-medium text-center transition-all ${
                ageGroup === grp
                  ? 'border-emerald-600 bg-emerald-50/80 text-emerald-800 font-semibold shadow-xs'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {grp}
            </button>
          ))}
        </div>
      </div>

      {/* City Location Search */}
      <div>
        <label htmlFor="onboarding-city-search" className="block text-xs font-semibold text-slate-700 mb-1.5">
          {t('onboarding.cityLabel')} <span className="text-slate-400 font-normal">{t('onboarding.cityHint')}</span>
        </label>

        <div className="relative">
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium text-slate-800 flex-1 truncate">
              {selectedLocation.display_name || `${selectedLocation.name}, ${selectedLocation.state}`}
            </span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-semibold">
              {t('landing.selectedBadge')}
            </span>
          </div>

          <div className="mt-2 relative">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                id="onboarding-city-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('onboarding.citySearch')}
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
              {isSearchingLocation && (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600 absolute right-3 top-2.5" />
              )}
            </div>

            {showLocationDropdown && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-20 overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto">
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
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="onboarding-household-size" className="text-xs font-semibold text-slate-700">
            {t('settings.householdSize')}
          </label>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
            {householdSize} {householdSize === 1 ? t('onboarding.person') : t('onboarding.people')}
          </span>
        </div>
        <input
          id="onboarding-household-size"
          type="range"
          min="1"
          max="12"
          value={householdSize}
          onChange={(e) => setHouseholdSize(parseInt(e.target.value, 10))}
          className="w-full accent-emerald-600 cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-slate-400 mt-1">
          <span>{t('onboarding.solo')}</span>
          <span>{t('onboarding.family')}</span>
          <span>{t('onboarding.jointFamily')}</span>
        </div>
      </div>
    </div>
  );
};
