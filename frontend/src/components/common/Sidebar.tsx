import React from 'react';
import { Logo } from './Logo';
import { useAuthSafe } from '../../context/AuthContext';
import { User } from '../../types';
import {
  LayoutDashboard,
  Bot,
  CalendarCheck,
  Home,
  LineChart,
  HelpCircle,
  Users,
  Settings,
  X,
  ExternalLink,
} from 'lucide-react';

export type SidebarTab =
  | 'dashboard'
  | 'assistant'
  | 'action_planner'
  | 'indoor_coach'
  | 'impact_tracker'
  | 'what_if'
  | 'community'
  | 'settings';

interface SidebarProps {
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onNavigateLanding: () => void;
  backendConnected?: boolean;
  user?: User | null;
}

interface NavItem {
  id: SidebarTab;
  label: string;
  icon: React.ElementType;
  badge?: string;
  phaseBadge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assistant', label: 'Air Quality Assistant', icon: Bot, phaseBadge: 'Live AI' },
  { id: 'action_planner', label: 'Daily Action Planner', icon: CalendarCheck, phaseBadge: 'Live AI' },
  { id: 'indoor_coach', label: 'Indoor Air Coach', icon: Home, phaseBadge: 'Live AI' },
  { id: 'impact_tracker', label: 'Impact Tracker', icon: LineChart, phaseBadge: 'Live' },
  { id: 'what_if', label: 'What-If Simulator', icon: HelpCircle, phaseBadge: 'Live' },
  { id: 'community', label: 'Community', icon: Users, phaseBadge: 'Live' },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
  onNavigateLanding,
  backendConnected = true,
  user: userProp,
}) => {
  const auth = useAuthSafe();
  const activeUser = userProp !== undefined ? userProp : auth?.user;

  // Active user name: defaults to "Ayush" if no profile exists
  const displayName = activeUser?.full_name || 'Ayush';

  // Dynamic avatar initials matching the header format
  const initials = (() => {
    if (!displayName || !displayName.trim()) return 'AY';
    const parts = displayName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  })();

  // Dynamic location / role subtitle
  const subtitle = (() => {
    if (activeUser?.lifestyle?.occupation && activeUser?.profile?.city) {
      return `${activeUser.lifestyle.occupation} (${activeUser.profile.city})`;
    }
    if (activeUser?.profile?.city) {
      return `Urban Resident (${activeUser.profile.city})`;
    }
    if (activeUser?.lifestyle?.occupation) {
      return activeUser.lifestyle.occupation;
    }
    return 'Urban Resident (Delhi)';
  })();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200/80 flex flex-col justify-between transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Header / Branding */}
        <div>
          <div className="h-20 flex items-center justify-between px-6 border-b border-slate-100">
            <Logo size="md" showTagline={true} onClick={onNavigateLanding} />
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav aria-label="Platform Modules" className="px-4 py-6 space-y-1">
            <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Platform Modules
            </p>

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    onCloseMobile();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all group focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive
                          ? 'text-emerald-600'
                          : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.phaseBadge && (
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-emerald-200/60 text-emerald-900'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.phaseBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Backend Status & User Profile */}
        <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/50">
          {/* Backend Status indicator */}
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-slate-200/80 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              ></span>
              <span className="font-medium text-slate-700">FastAPI Backend</span>
            </div>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${
                backendConnected
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {backendConnected ? 'Online (v1.0)' : 'Connecting...'}
            </span>
          </div>

          {/* User profile snippet */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-semibold flex items-center justify-center text-sm shadow-xs shrink-0">
                {initials}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-slate-800 truncate" title={displayName}>
                  {displayName}
                </span>
                <span className="text-[11px] text-slate-400 truncate" title={subtitle}>
                  {subtitle}
                </span>
              </div>
            </div>

            <button
              onClick={onNavigateLanding}
              title="Return to Landing Page"
              aria-label="Return to Landing Page"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors shrink-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
