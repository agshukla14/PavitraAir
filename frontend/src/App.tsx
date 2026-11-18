import React, { useState, useEffect } from 'react';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';

type ViewMode = 'landing' | 'login' | 'register' | 'dashboard';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>(() => {
    // Read initial route from URL hash if provided
    const hash = window.location.hash.replace('#', '') as ViewMode;
    if (['landing', 'login', 'register', 'dashboard'].includes(hash)) {
      return hash;
    }
    return 'landing';
  });

  // Keep URL hash in sync for clean back/forward browser navigation
  const navigate = (view: ViewMode) => {
    setCurrentView(view);
    window.location.hash = view === 'landing' ? '' : view;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as ViewMode;
      if (['landing', 'login', 'register', 'dashboard'].includes(hash)) {
        setCurrentView(hash);
      } else if (!hash) {
        setCurrentView('landing');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  switch (currentView) {
    case 'login':
      return <LoginPage onNavigate={navigate} />;
    case 'register':
      return <RegisterPage onNavigate={navigate} />;
    case 'dashboard':
      return <DashboardPage onNavigateLanding={() => navigate('landing')} />;
    case 'landing':
    default:
      return <LandingPage onNavigate={navigate} />;
  }
};

export default App;
