import React from 'react';
import { Compass, Lightbulb, CheckSquare, Award } from 'lucide-react';

export const HowItWorksSection: React.FC = () => {
  const steps = [
    {
      step: '01',
      title: 'Understand Your Environment',
      description:
        'Connect your location to view real-time AQI, PM2.5 concentrations, and diurnal smog dispersion patterns in plain, understandable terms.',
      icon: Compass,
      accent: 'emerald',
    },
    {
      step: '02',
      title: 'Get Personalized Recommendations',
      description:
        'Receive smart alerts tailored to your health profile, exercise routines, and daily commute before air quality peaks.',
      icon: Lightbulb,
      accent: 'sky',
    },
    {
      step: '03',
      title: 'Take Action',
      description:
        'Implement low-emission habits, adjust indoor ventilation timing, and complete daily clean-air checklist milestones.',
      icon: CheckSquare,
      accent: 'emerald',
    },
    {
      step: '04',
      title: 'Measure Your Impact',
      description:
        'Track reduced particulate exposure, monitor indoor purity scores, and celebrate your tangible community CO2 savings.',
      icon: Award,
      accent: 'sky',
    },
  ];

  return (
    <section id="how-it-works" className="py-20 sm:py-24 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-sky-600 bg-sky-50 px-3 py-1 rounded-full border border-sky-200">
            Simple 4-Step Flow
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            How PavitraAir Transforms Your Daily Environment
          </h2>
          <p className="text-base sm:text-lg text-slate-600">
            A frictionless journey from passive pollution awareness to proactive, health-saving protection.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {steps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-card transition-all relative flex flex-col justify-between"
              >
                <div>
                  {/* Step Number Badge */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl font-black text-slate-200 tracking-tight">
                      {item.step}
                    </span>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
                      <Icon className="w-5 h-5 text-emerald-600" />
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-100 flex items-center text-[11px] font-semibold text-emerald-700">
                  <span>Step {idx + 1} of 4</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
