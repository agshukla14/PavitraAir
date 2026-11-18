import React from 'react';
import { Leaf, Bike, Flame, TreePine, Zap } from 'lucide-react';

export const SustainabilitySection: React.FC = () => {
  const pillars = [
    {
      title: 'Active & Clean Commuting',
      description: 'Replacing short solo car trips with metro rail or cycling curbs toxic near-ground tailpipe exhaust.',
      icon: Bike,
    },
    {
      title: 'Zero Waste & Biomass Burning',
      description: 'Promoting community composting and leaf-mulching to curb neighborhood waste and leaf burning during winter.',
      icon: Flame,
    },
    {
      title: 'Urban Micro-Forestry & Greenery',
      description: 'Encouraging indoor air-filtering plants and balcony gardens to buffer outdoor particulate penetration.',
      icon: TreePine,
    },
    {
      title: 'Energy Efficiency at Home',
      description: 'Optimizing heater and purifier runtimes to balance respiratory purity with responsible grid power consumption.',
      icon: Zap,
    },
  ];

  return (
    <section id="about" className="py-20 sm:py-24 bg-gradient-to-b from-white to-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            <Leaf className="w-3.5 h-3.5 text-emerald-600" />
            <span>Community Climate Stewardship</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Micro-Actions Today for Breathable Skies Tomorrow
          </h2>
          <p className="text-base sm:text-lg text-slate-600">
            Air quality isn't just something to endure; it's a shared environment we actively shape. PavitraAir connects personal wellness to tangible environmental action.
          </p>
        </div>

        {/* Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-card transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">
                  {pillar.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Communities Banner */}
        <div className="mt-14 p-8 rounded-3xl bg-emerald-50 border border-emerald-200/80 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-lg font-bold text-emerald-950">
              Built for Diverse Urban Communities
            </h3>
            <p className="text-xs sm:text-sm text-emerald-800 max-w-2xl">
              Whether you are a parent safeguarding your toddler, a university student cycling between campuses, or a caregiver supporting elderly parents, PavitraAir provides the precise intelligence you need.
            </p>
          </div>

          <div className="flex -space-x-2 shrink-0">
            {['FA', 'CS', 'WP', 'EL', 'CC'].map((initials) => (
              <div
                key={initials}
                className="w-10 h-10 rounded-full bg-emerald-700 border-2 border-white text-white font-bold text-xs flex items-center justify-center shadow-xs"
                title="Community groups"
              >
                {initials}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
