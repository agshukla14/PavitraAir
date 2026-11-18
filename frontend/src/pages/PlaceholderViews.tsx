import React from 'react';
import { SidebarTab } from '../components/common/Sidebar';
import {
  Bot,
  CalendarCheck,
  Home,
  LineChart,
  HelpCircle,
  Users,
  Settings,
  ShieldCheck,
  Layers,
  ChevronRight,
} from 'lucide-react';

interface PlaceholderViewProps {
  tab: SidebarTab;
  onGoToDashboard: () => void;
}

export const PlaceholderViews: React.FC<PlaceholderViewProps> = ({
  tab,
  onGoToDashboard,
}) => {
  const meta: Record<
    SidebarTab,
    {
      title: string;
      tagline: string;
      icon: React.ElementType;
      phase: string;
      color: string;
      bgColor: string;
      description: string;
      plannedCapabilities: string[];
    }
  > = {
    dashboard: {
      title: 'Main Dashboard',
      tagline: 'Platform Overview',
      icon: Layers,
      phase: 'Phase 1 Active',
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      description: 'Central operational dashboard.',
      plannedCapabilities: [],
    },
    assistant: {
      title: 'Air Quality Assistant',
      tagline: 'Conversational GenAI Environmental Companion',
      icon: Bot,
      phase: 'Phase 2 (Targeted Next)',
      color: 'text-sky-600',
      bgColor: 'bg-sky-50',
      description:
        'Ask real-time questions about outdoor exercise safety, personalized inhaler/mask precautions, and hyper-local smog behavior using natural language.',
      plannedCapabilities: [
        'Direct natural language queries: "Can I take my 6-year-old to the park at 4 PM?"',
        'Multi-lingual conversational support for families and elderly caregivers',
        'Integration with Gemini LLM models for synthesized medical-grade advice',
        'Proactive push notifications for sudden severe inversion events',
      ],
    },
    action_planner: {
      title: 'Daily Action Planner',
      tagline: 'Time-Blocked Diurnal Smog Schedule Optimizer',
      icon: CalendarCheck,
      phase: 'Phase 2 (Targeted Next)',
      color: 'text-teal-600',
      bgColor: 'bg-teal-50',
      description:
        'Sync your calendar to dynamically reschedule outdoor jogs, school drop-offs, and highway commutes into lowest particulate concentration windows.',
      plannedCapabilities: [
        'Automated calendar sync with Google Calendar & Outlook',
        'Dynamic smog-safe commute window calculations',
        'Low-emission routing suggestions for electric & public transit',
        'Morning & evening daily action checklists',
      ],
    },
    indoor_coach: {
      title: 'Indoor Air Coach',
      tagline: 'Science-Backed Living Space Purification',
      icon: Home,
      phase: 'Phase 2 (Targeted Next)',
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      description:
        'Optimize your home environment through targeted HEPA purifier duty cycles, smart cross-ventilation triggers, and indoor VOC source management.',
      plannedCapabilities: [
        'Room-by-room air quality mapping and volume calculations',
        'HEPA / Carbon filter lifespan predictions and replacement alerts',
        'Automated window opening/closing advisory windows',
        'Cooking fumes and indoor incense particulate warnings',
      ],
    },
    impact_tracker: {
      title: 'Impact Tracker',
      tagline: 'Personal Carbon Savings & Wellness Metrics',
      icon: LineChart,
      phase: 'Phase 2 (Targeted Next)',
      color: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
      description:
        'Quantify how your low-emission commuting choices translate to reduced personal PM2.5 inhalation and cumulative kilograms of CO2 saved.',
      plannedCapabilities: [
        'Personal CO2 emission reduction ledger (calculated per clean commute)',
        'Lung-intake particulate avoidance estimate (µg of PM2.5 averted)',
        'Monthly sustainability badges and shareable progress cards',
        'Long-term family wellness score trends',
      ],
    },
    what_if: {
      title: 'What-If Simulator',
      tagline: 'Interactive Urban Environmental Modeling',
      icon: HelpCircle,
      phase: 'Phase 3 (Subsequent Phase)',
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      description:
        'Simulate how municipal or neighborhood changes—such as 30% EV adoption, odd-even rules, or no-burn bans—would impact localized air quality.',
      plannedCapabilities: [
        'Interactive vehicle fleet composition sliders (EV vs. Diesel vs. Metro)',
        'Meteorological variation simulations (wind speed, temperature inversion)',
        'Neighborhood micro-intervention scenario testing',
        'Educational simulations for students and urban planners',
      ],
    },
    community: {
      title: 'Community Challenges',
      tagline: 'Neighborhood Leagues & Collective Action',
      icon: Users,
      phase: 'Phase 3 (Subsequent Phase)',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      description:
        'Join your housing society, university campus, or office park to compete in monthly clean air leagues and collective carpooling challenges.',
      plannedCapabilities: [
        'Neighborhood leaderboards and carpool coordination clusters',
        'Community clean-air pledges and group carbon milestones',
        'Crowdsourced air quality reporting and anomaly flagging',
        'Resident Welfare Association (RWA) green certifications',
      ],
    },
    settings: {
      title: 'Platform Settings',
      tagline: 'User Profile, Locations & Preferences',
      icon: Settings,
      phase: 'Phase 1 Active (Configurable)',
      color: 'text-slate-700',
      bgColor: 'bg-slate-100',
      description:
        'Configure your monitoring locations, notification sensitivities, household member health profiles, and backend API connection parameters.',
      plannedCapabilities: [
        'Default station selection: New Delhi, Mumbai, Bengaluru, Kolkata, Hyderabad',
        'Household vulnerability profiles (infants, elderly, asthma/COPD)',
        'Backend connection endpoint override (VITE_API_BASE_URL)',
        'Dark mode and UI density controls',
      ],
    },
  };

  const current = meta[tab] || meta.dashboard;
  const Icon = current.icon;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center ${current.bgColor} ${current.color} shadow-2xs`}
            >
              <Icon className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {current.title}
                </h1>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                  {current.phase}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {current.tagline}
              </p>
            </div>
          </div>

          <button
            onClick={onGoToDashboard}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-4 py-2.5 rounded-xl border border-emerald-200 transition-colors w-fit cursor-pointer"
          >
            <span>Return to Dashboard</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Narrative Description */}
        <div className="py-6 max-w-3xl">
          <p className="text-base text-slate-700 leading-relaxed font-normal">
            {current.description}
          </p>
        </div>

        {/* Planned Capabilities Grid */}
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Architectural Blueprint & Roadmap Deliverables
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {current.plannedCapabilities.map((cap, i) => (
              <div
                key={i}
                className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/60 flex items-start gap-3 text-xs text-slate-700"
              >
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                  {i + 1}
                </div>
                <span className="leading-relaxed font-medium">{cap}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Phase Isolation Assurance Card */}
        <div className="mt-8 p-4 rounded-xl bg-amber-50/60 border border-amber-200/80 text-xs text-amber-900 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold block">
              Architectural Readiness & Phase Discipline
            </span>
            <p className="text-amber-800 leading-relaxed text-[11px]">
              Per project specification, this module router is pre-structured in the FastAPI backend (`/api/{tab === 'assistant' ? 'recommendations' : tab === 'action_planner' ? 'activities' : tab === 'community' ? 'community' : 'users'}`) and database schema contracts are ready for activation in upcoming phases.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
