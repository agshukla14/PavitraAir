import React from 'react';
import { Logo } from './Logo';
import { ShieldCheck, Wind, Leaf } from 'lucide-react';

interface FooterProps {
  onNavigate: (view: 'landing' | 'login' | 'register' | 'dashboard') => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-800">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <div className="text-white">
              <Logo size="md" showTagline={true} />
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              AI-powered clean air and sustainable living platform. Helping families, students, and professionals breathe cleaner air during peak urban smog.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1.5 rounded-lg w-fit">
              <Leaf className="w-3.5 h-3.5" />
              <span>Dedicated to Clean Air & Net Zero</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Live Dashboard
                </button>
              </li>
              <li>
                <a href="#features" className="hover:text-emerald-400 transition-colors">
                  Features Overview
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-emerald-400 transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#why-pavitraair" className="hover:text-emerald-400 transition-colors">
                  Why PavitraAir
                </a>
              </li>
            </ul>
          </div>

          {/* Environmental Mission */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              Target Communities
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>• Families with Children & Elders</li>
              <li>• College Students & Commuters</li>
              <li>• Working Professionals</li>
              <li>• Urban Runners & Athletes</li>
              <li>• Housing Societies & Resident Welfare</li>
            </ul>
          </div>

          {/* Architecture Status */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-2">
              Phase 1 Architecture
            </h4>
            <div className="p-3 rounded-lg bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300 space-y-1.5">
              <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>Foundational Prototype</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-normal">
                Scalable modular frontend & FastAPI backend. Live sensor APIs, AI personal recommendations, and simulator activate in Phase 2.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom copyright and disclaimer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} PavitraAir Technologies. All rights reserved.</p>
          <div className="flex items-center gap-1">
            <span>Built with commitment for clean urban breathing</span>
            <Wind className="w-3.5 h-3.5 text-sky-400 ml-1 inline" />
          </div>
        </div>
      </div>
    </footer>
  );
};
