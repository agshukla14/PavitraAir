import React, { useState } from 'react';
import { LanguageSwitcher } from '@/shared/components/LanguageSwitcher';
import { useI18n } from '@/context/I18nContext';
import { getLocaleTag, translateAqiCategory } from '@/i18n/helpers';
import {
  MapPin,
  Calendar,
  Bell,
  Menu,
  RotateCw,
  Search,
  LogOut,
  Settings as SettingsIcon,
} from 'lucide-react';
import { LocationItem, AirQualityData, User } from '@/shared/types';

interface DashboardHeaderProps {
  user: User | null;
  selectedLocation: LocationItem;
  isDemoMode: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  airQuality: AirQualityData | null;
  onOpenMobileSidebar: () => void;
  onOpenLocationModal: () => void;
  onToggleDemoMode: () => void;
  onRefreshTelemetry: () => void;
  onNavigateSettings: () => void;
  onLogout: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  user,
  selectedLocation,
  isDemoMode,
  isLoading,
  isRefreshing,
  airQuality,
  onOpenMobileSidebar,
  onOpenLocationModal,
  onToggleDemoMode,
  onRefreshTelemetry,
  onNavigateSettings,
  onLogout,
}) => {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const { language, t } = useI18n();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('header.goodMorning');
    if (hour < 17) return t('header.goodAfternoon');
    return t('header.goodEvening');
  };

  const formattedDate = new Intl.DateTimeFormat(getLocaleTag(language), {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const initials = user?.full_name
    ? user.full_name.trim().includes(' ')
      ? user.full_name
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase()
      : user.full_name.trim().slice(0, 2).toUpperCase()
    : 'AY';

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        {/* Mobile Hamburger Button */}
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Greeting & Date */}
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <span>
              {getGreeting()}, {user?.full_name ? user.full_name.split(' ')[0] : t('header.user')}
            </span>
            <span className="hidden sm:inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
          </h2>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{formattedDate}</span>
          </div>
        </div>
      </div>

      {/* Right Header Controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Functional Location Selector Button */}
        <button
          type="button"
          onClick={onOpenLocationModal}
          aria-label={`Current monitoring location: ${selectedLocation.name}. Click to search or change location.`}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer max-w-[200px] sm:max-w-[240px] focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
          title="Click to search or change monitoring location"
        >
          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="truncate">{selectedLocation.name}</span>
          <Search className="w-3 h-3 text-slate-400 shrink-0 ml-0.5" />
        </button>

        {/* Language Switcher */}
        <LanguageSwitcher />

        {/* Smog Day Demo Mode Toggle */}
        <button
          type="button"
          onClick={onToggleDemoMode}
          aria-label={isDemoMode ? 'Disable Smog Day Demo simulation' : 'Enable Smog Day Demo simulation'}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border shadow-2xs focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-none ${
            isDemoMode
              ? 'bg-rose-50 text-rose-700 border-rose-300 ring-1 ring-rose-400'
              : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
          }`}
          title="Toggle simulated Smog Day severe emergency episode"
        >
          <span className={`w-2 h-2 rounded-full ${isDemoMode ? 'bg-rose-500 animate-ping' : 'bg-slate-400'}`} />
          <span className="hidden sm:inline">{isDemoMode ? t('header.demoActive') : t('header.smogDemo')}</span>
        </button>

        {/* Refresh Button */}
        <button
          type="button"
          onClick={onRefreshTelemetry}
          disabled={isLoading || isRefreshing}
          aria-label="Refresh environmental telemetry readings"
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
          title="Refresh telemetry readings"
        >
          <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
        </button>

        {/* Notification Bell with Dropdown */}
        <div className="relative">
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Environmental alerts"
          >
            <Bell className="w-5 h-5" />
            {airQuality && airQuality.aqi > 100 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-orange-500 rounded-full ring-2 ring-white"></span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-50 text-xs space-y-3 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="font-bold text-slate-800">{t('header.alerts')}</span>
                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                  {t('header.feed')}
                </span>
              </div>

              <div className="space-y-2">
                {airQuality && (
                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-900 space-y-1">
                    <span className="font-bold block text-[11px]">
                      {translateAqiCategory(airQuality.category, t)} (US AQI {airQuality.aqi})
                    </span>
                    <p className="text-[11px] text-amber-800">
                      {airQuality.category_meta?.alert || t('header.defaultAlert')}
                    </p>
                  </div>
                )}

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 space-y-1">
                  <span className="font-bold block text-[11px]">{t('header.disclaimerTitle')}</span>
                  <p className="text-[11px] text-slate-500">
                    {t('header.disclaimerText')}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setNotificationsOpen(false)}
                className="w-full text-center py-1.5 text-[11px] text-slate-400 hover:text-slate-700 font-medium cursor-pointer"
              >
                {t('common.close')}
              </button>
            </div>
          )}
        </div>

        {/* User Profile Avatar & Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="w-8 h-8 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-xs shadow-xs hover:ring-2 hover:ring-emerald-400 transition-all cursor-pointer"
            aria-label="User account menu"
          >
            {initials}
          </button>

          {profileDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 text-xs animate-in fade-in slide-in-from-top-2">
              <div className="px-3 py-2 border-b border-slate-100">
                <div className="font-bold text-slate-900 truncate">{user?.full_name || 'User Account'}</div>
                <div className="text-[11px] text-slate-400 truncate">{user?.email || 'Authenticated User'}</div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    onNavigateSettings();
                  }}
                  className="w-full px-3 py-2 text-left text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <SettingsIcon className="w-3.5 h-3.5 text-slate-500" />
                  <span>{t('header.profileSettings')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    onLogout();
                  }}
                  className="w-full px-3 py-2 text-left text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-500" />
                  <span>{t('nav.logout')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
