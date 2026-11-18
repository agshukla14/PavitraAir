import React from 'react';
import {
  Gauge,
  Bot,
  CalendarCheck,
  Home,
  LineChart,
  Users,
  ArrowUpRight,
} from 'lucide-react';

interface FeaturesSectionProps {
  onSelectFeature?: (featureId: string) => void;
}

export const FeaturesSection: React.FC<FeaturesSectionProps> = ({ onSelectFeature }) => {
  const features = [
    {
      id: 'smart-aqi',
      title: 'Smart AQI Intelligence',
      description:
        'Hyperlocal air quality data aggregating PM2.5, PM10, temperature, and dispersion factors to understand what you breathe every hour.',
      icon: Gauge,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-100',
      badge: 'Core Feature',
    },
    {
      id: 'ai-assistant',
      title: 'AI Personal Assistant',
      description:
        'Context-aware recommendations driven by generative intelligence, tailored to your family profile, commute habits, and respiratory sensitivities.',
      icon: Bot,
      color: 'text-sky-600',
      bgColor: 'bg-sky-50',
      borderColor: 'border-sky-100',
      badge: 'GenAI Ready',
    },
    {
      id: 'daily-planner',
      title: 'Daily Clean Air Planner',
      description:
        'Proactive daily schedules that optimize running windows, school commutes, and errands during minimum diurnal smog intensity.',
      icon: CalendarCheck,
      color: 'text-teal-600',
      bgColor: 'bg-teal-50',
      borderColor: 'border-teal-100',
      badge: 'Productivity',
    },
    {
      id: 'indoor-coach',
      title: 'Indoor Air Quality Coach',
      description:
        'Scientific room ventilation alerts, purifiers duty cycles, and simple indoor source avoidance (cooking fumes, incense, and VOCs).',
      icon: Home,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-100',
      badge: 'Home Health',
    },
    {
      id: 'impact-tracker',
      title: 'Environmental Impact Tracker',
      description:
        'Quantify your personal reduction in air pollution exposure and estimated kilograms of CO2 saved through clean commuting.',
      icon: LineChart,
      color: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-100',
      badge: 'Analytics',
    },
    {
      id: 'community-challenges',
      title: 'Community Challenges',
      description:
        'Join neighborhood and college collectives to reduce local emissions, carpool, and create greener, more breathable urban corridors.',
      icon: Users,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-100',
      badge: 'Social Good',
    },
  ];

  return (
    <section id="features" className="py-20 sm:py-24 bg-white border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Comprehensive Platform
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            An Intelligent Ecosystem for Pure Air & Sustainable Living
          </h2>
          <p className="text-base sm:text-lg text-slate-600">
            PavitraAir bridges the gap between environmental monitoring and decisive, healthy daily lifestyle adjustments.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.id}
                onClick={() => onSelectFeature?.(feature.id)}
                className="bg-[#F8FAFC] rounded-2xl p-7 border border-slate-200/80 hover:border-emerald-300 hover:shadow-card transition-all duration-200 flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center ${feature.bgColor} ${feature.borderColor} border`}
                    >
                      <Icon className={`w-6 h-6 ${feature.color}`} />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full">
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mb-2.5 group-hover:text-emerald-700 transition-colors">
                    {idx + 1}. {feature.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>

                <div className="pt-5 mt-6 border-t border-slate-200/60 flex items-center justify-between text-xs font-semibold text-slate-500 group-hover:text-emerald-600 transition-colors">
                  <span>Explore module</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
