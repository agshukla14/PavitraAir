import React from 'react';
import { Navbar } from '../components/common/Navbar';
import { HeroSection } from '../components/landing/HeroSection';
import { FeaturesSection } from '../components/landing/FeaturesSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { WhyPavitraAirSection } from '../components/landing/WhyPavitraAirSection';
import { SustainabilitySection } from '../components/landing/SustainabilitySection';
import { Footer } from '../components/common/Footer';

interface LandingPageProps {
  onNavigate: (view: 'landing' | 'login' | 'register' | 'dashboard') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar onNavigate={onNavigate} currentView="landing" />

      <main className="flex-1">
        <HeroSection
          onGetStarted={() => onNavigate('dashboard')}
          onExploreFeatures={() => {
            const elem = document.getElementById('features');
            elem?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <FeaturesSection
          onSelectFeature={() => onNavigate('dashboard')}
        />

        <HowItWorksSection />

        <WhyPavitraAirSection />

        <SustainabilitySection />
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
};
