import React from 'react';
import { ShieldCheck, HeartPulse, Sparkles, AlertOctagon } from 'lucide-react';

export const WhyPavitraAirSection: React.FC = () => {
  return (
    <section id="why-pavitraair" className="py-20 sm:py-24 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Problem & Motivation */}
          <div className="lg:col-span-6 space-y-6">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              The Winter Smog Challenge
            </span>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Why PavitraAir is Crucial for Modern Urban Living
            </h2>

            <p className="text-base text-slate-600 leading-relaxed">
              Every winter, urban centers across India and the globe face hazardous thermal inversions that trap particulate matter (PM2.5) near ground level. Most weather apps only display an abstract AQI number without telling you what to actually do.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertOctagon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    The Silent Health Burden
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Long-term PM2.5 exposure penetrates deep into the bloodstream, triggering asthma, cardiovascular strain, and fatigue among young students and senior citizens.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Actionable Guidance, Not Just Sensor Charts
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    PavitraAir translates sensor readings into clear daily guidance: safe jogging hours, school commute windows, and indoor air purification schedules.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 mt-0.5">
                  <HeartPulse className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Dual Focus: Protection + Sustainability
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    We help individuals protect their immediate health while empowering collective micro-habits that curb urban vehicle emissions over time.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Comparative Feature Box */}
          <div className="lg:col-span-6 bg-slate-900 text-white rounded-3xl p-8 sm:p-10 shadow-xl border border-slate-800 relative overflow-hidden">
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-4">
                <h3 className="text-xl font-bold text-white mb-1">
                  How PavitraAir Compares
                </h3>
                <p className="text-xs text-slate-400">
                  Moving beyond generic weather apps to dedicated environmental health intelligence
                </p>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
                  <span className="text-xs text-rose-400 font-semibold block">
                    Traditional Weather Apps
                  </span>
                  <p className="text-xs text-slate-300">
                    Generic temperature forecasts with a static AQI widget; no indoor advice, zero lifestyle recommendations, no emission mitigation tools.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-emerald-400 font-bold block">
                      PavitraAir Platform
                    </span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                      Holistic Solution
                    </span>
                  </div>
                  <p className="text-xs text-slate-200">
                    AI-powered daily routines, indoor purifier duty-cycle coaching, sustainable commuting incentives, and family-specific air exposure defense.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800">
                <span>Designed for clean urban respiratory defense</span>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
