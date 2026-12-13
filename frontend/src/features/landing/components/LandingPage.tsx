import React from 'react';
import { Navbar } from '@/shared/components/Navbar';
import { HeroSection } from '@/features/landing/components/HeroSection';
import { FeaturesSection } from '@/features/landing/components/FeaturesSection';
import { HowItWorksSection } from '@/features/landing/components/HowItWorksSection';
import { WhyPavitraAirSection } from '@/features/landing/components/WhyPavitraAirSection';
import { SustainabilitySection } from '@/features/landing/components/SustainabilitySection';
import { Footer } from '@/shared/components/Footer';

interface LandingPageProps {
  onNavigate: (view: 'landing' | 'login' | 'register' | 'dashboard') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar onNavigate={onNavigate} currentView="landing" />

      <main id="main-content" tabIndex={-1} className="flex-1">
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
