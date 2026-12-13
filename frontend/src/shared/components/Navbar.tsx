import React, { useState } from 'react';
import { Logo } from './Logo';
import { Menu, X, ArrowRight } from 'lucide-react';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useI18n } from '@/context/I18nContext';

interface NavbarProps {
  onNavigate: (view: 'landing' | 'login' | 'register' | 'dashboard') => void;
  currentView?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onNavigate, currentView = 'landing' }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useI18n();

  const handleScrollTo = (sectionId: string) => {
    if (currentView !== 'landing') {
      onNavigate('landing');
      setTimeout(() => {
        const elem = document.getElementById(sectionId);
        elem?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const elem = document.getElementById(sectionId);
      elem?.scrollIntoView({ behavior: 'smooth' });
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-slate-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Logo
              size="md"
              showTagline={true}
              onClick={() => onNavigate('landing')}
            />
          </div>

          {/* Desktop Nav Items */}
          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-600">
            <button
              onClick={() => {
                onNavigate('landing');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-emerald-600 transition-colors cursor-pointer"
            >
              {t('nav.home', 'Home')}
            </button>
            <button
              onClick={() => handleScrollTo('features')}
              className="hover:text-emerald-600 transition-colors cursor-pointer"
            >
              {t('nav.features', 'Features')}
            </button>
            <button
              onClick={() => handleScrollTo('how-it-works')}
              className="hover:text-emerald-600 transition-colors cursor-pointer"
            >
              {t('nav.howItWorks', 'How It Works')}
            </button>
            <button
              onClick={() => handleScrollTo('about')}
              className="hover:text-emerald-600 transition-colors cursor-pointer"
            >
              {t('nav.about', 'About')}
            </button>
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            <LanguageSwitcher />
            <button
              onClick={() => onNavigate('login')}
              className="text-sm font-semibold text-slate-700 hover:text-emerald-600 px-3.5 py-2 transition-colors cursor-pointer"
            >
              {t('nav.login', 'Login')}
            </button>
            <button
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] px-4 py-2.5 rounded-lg shadow-sm hover:shadow transition-all cursor-pointer"
            >
              <span>{t('nav.getStarted', 'Get Started')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Toggle menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div id="mobile-nav" className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-6 space-y-3 shadow-lg animate-in slide-in-from-top duration-200">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-semibold uppercase text-slate-500 tracking-wider">Language</span>
            <LanguageSwitcher />
          </div>
          <div className="flex flex-col space-y-2 pt-2">
            <button
              onClick={() => {
                onNavigate('landing');
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-left px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-md"
            >
              {t('nav.home', 'Home')}
            </button>
            <button
              onClick={() => handleScrollTo('features')}
              className="text-left px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-md"
            >
              {t('nav.features', 'Features')}
            </button>
            <button
              onClick={() => handleScrollTo('how-it-works')}
              className="text-left px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-md"
            >
              {t('nav.howItWorks', 'How It Works')}
            </button>
            <button
              onClick={() => handleScrollTo('about')}
              className="text-left px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-md"
            >
              {t('nav.about', 'About')}
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col gap-2.5">
            <button
              onClick={() => {
                onNavigate('login');
                setMobileMenuOpen(false);
              }}
              className="w-full text-center py-2.5 text-sm font-semibold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              {t('nav.login', 'Login')}
            </button>
            <button
              onClick={() => {
                onNavigate('dashboard');
                setMobileMenuOpen(false);
              }}
              className="w-full text-center py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
            >
              {t('nav.getStarted', 'Get Started')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
