import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { Loader2 } from 'lucide-react';

export type ViewMode = 'landing' | 'login' | 'register' | 'dashboard' | 'onboarding';

const AppContent: React.FC = () => {
  const { isAuthenticated, isLoading, onboardingCompleted } = useAuth();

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

  // Protected route enforcement
  useEffect(() => {
    if (isLoading) return;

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
      }
      // If authenticated user visits dashboard without completing onboarding
      if (currentView === 'dashboard' && !onboardingCompleted) {
        navigate('onboarding');
      }
    }
  }, [isAuthenticated, isLoading, onboardingCompleted, currentView]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
          Verifying PavitraAir Session...
        </span>
      </div>
    );
  }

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

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
