import React, { useState, useEffect, Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { I18nProvider } from '@/context/I18nContext';
import { Loader2 } from 'lucide-react';

const LandingPage = lazy(() => import('@/features/landing/components/LandingPage').then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import('@/features/auth/components/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/features/auth/components/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const DashboardPage = lazy(() => import('@/features/dashboard/components/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const OnboardingPage = lazy(() => import('@/features/onboarding/components/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));

export type ViewMode = 'landing' | 'login' | 'register' | 'dashboard' | 'onboarding';

const AppContent: React.FC = () => {
  const { isAuthenticated, isInitializing, onboardingCompleted } = useAuth();

  const [currentView, setCurrentView] = useState<ViewMode>(() => {
    const hash = window.location.hash.replace('#', '') as ViewMode;
    if (['landing', 'login', 'register', 'dashboard', 'onboarding'].includes(hash)) {
      return hash;
    }
    return 'landing';
  });

  const navigate = (view: ViewMode) => {
    setCurrentView(view);
    window.location.hash = view === 'landing' ? '' : view;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as ViewMode;
      if (['landing', 'login', 'register', 'dashboard', 'onboarding'].includes(hash)) {
        setCurrentView(hash);
      } else if (!hash) {
        setCurrentView('landing');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Focus management on view transitions for keyboard & screen reader accessibility
  useEffect(() => {
    const mainEl = document.getElementById('main-content');
    if (mainEl) {
      mainEl.setAttribute('tabindex', '-1');
      mainEl.focus({ preventScroll: true });
    }
  }, [currentView]);

  // Protected route enforcement
  useEffect(() => {
    if (isInitializing) return;

    if (!isAuthenticated) {
      // Unauthenticated users trying to access dashboard or onboarding are redirected to login
      if (currentView === 'dashboard' || currentView === 'onboarding') {
        navigate('login');
      }
    } else {
      // Authenticated users trying to access login/register get routed appropriately
      if (currentView === 'login' || currentView === 'register') {
        if (!onboardingCompleted) {
          navigate('onboarding');
        } else {
          navigate('dashboard');
        }
      } else if (currentView === 'dashboard' && !onboardingCompleted) {
        navigate('onboarding');
      } else if (currentView === 'onboarding' && onboardingCompleted) {
        navigate('dashboard');
      }
    }
  }, [isAuthenticated, isInitializing, onboardingCompleted, currentView]);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
          Verifying PavitraAir Session...
        </span>
      </div>
    );
  }

  const renderView = () => {
    switch (currentView) {
      case 'login':
        return <LoginPage onNavigate={navigate} />;
      case 'register':
        return <RegisterPage onNavigate={navigate} />;
      case 'onboarding':
        return <OnboardingPage onComplete={() => navigate('dashboard')} />;
      case 'dashboard':
        return <DashboardPage onNavigateLanding={() => navigate('landing')} />;
      case 'landing':
      default:
        return <LandingPage onNavigate={navigate} />;
    }
  };

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-emerald-700 focus:text-white focus:rounded-lg focus:shadow-xl focus:outline-hidden focus:ring-2 focus:ring-white text-sm font-semibold"
      >
        Skip to main content
      </a>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
              Loading PavitraAir...
            </span>
          </div>
        }
      >
        {renderView()}
      </Suspense>
    </>
  );
};

export const App: React.FC = () => {
  return (
    <I18nProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </I18nProvider>
  );
};

export default App;
