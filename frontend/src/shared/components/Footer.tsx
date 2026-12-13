import React from 'react';
import { Logo } from './Logo';
import { ShieldCheck, Wind, Leaf } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';

interface FooterProps {
  onNavigate: (view: 'landing' | 'login' | 'register' | 'dashboard') => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { t } = useI18n();

  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-800">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <div className="text-white">
              <Logo size="md" showTagline={true} dark={true} />
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              {t('footer.desc')}
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1.5 rounded-lg w-fit">
              <Leaf className="w-3.5 h-3.5" />
              <span>{t('footer.netZero')}</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              {t('footer.platform')}
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  {t('footer.liveDashboard')}
                </button>
              </li>
              <li>
                <a href="#features" className="hover:text-emerald-400 transition-colors">
                  {t('footer.featuresOverview')}
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-emerald-400 transition-colors">
                  {t('nav.howItWorks')}
                </a>
              </li>
              <li>
                <a href="#why-pavitraair" className="hover:text-emerald-400 transition-colors">
                  {t('nav.whyPavitraAir')}
                </a>
              </li>
            </ul>
          </div>

          {/* Environmental Mission */}
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-4">
              {t('footer.communities')}
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>• {t('footer.comm1')}</li>
              <li>• {t('footer.comm2')}</li>
              <li>• {t('footer.comm3')}</li>
              <li>• {t('footer.comm4')}</li>
              <li>• {t('footer.comm5')}</li>
            </ul>
          </div>

          {/* Architecture Status */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white mb-2">
              {t('footer.archTitle')}
            </h4>
            <div className="p-3 rounded-lg bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300 space-y-1.5">
              <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>{t('footer.archBadge')}</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-normal">
                {t('footer.archDesc')}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom copyright and disclaimer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>{t('footer.rights', { year: String(new Date().getFullYear()) })}</p>
          <div className="flex items-center gap-1">
            <span>{t('footer.builtWith')}</span>
            <Wind className="w-3.5 h-3.5 text-sky-400 ml-1 inline" />
          </div>
        </div>
      </div>
    </footer>
  );
};
