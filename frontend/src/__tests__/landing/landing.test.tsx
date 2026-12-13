import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('@/api', () => ({
  apiClient: {
    getCurrentAirQuality: vi.fn().mockResolvedValue({
      aqi: 142,
      category: 'Unhealthy for Sensitive Groups',
      pm25: 52.0,
      temperature: 21.0,
      location: 'New Delhi',
    }),
  },
}));

import { HeroSection } from '@/features/landing/components/HeroSection';
import { FeaturesSection } from '@/features/landing/components/FeaturesSection';
import { HowItWorksSection } from '@/features/landing/components/HowItWorksSection';
import { WhyPavitraAirSection } from '@/features/landing/components/WhyPavitraAirSection';
import { SustainabilitySection } from '@/features/landing/components/SustainabilitySection';
import { LandingPage } from '@/features/landing/components/LandingPage';

describe('Landing Page & Content Sections Suite', () => {
  it('renders HeroSection with headline and triggers CTAs', () => {
    const handleGetStarted = vi.fn();
    const handleExploreFeatures = vi.fn();

    render(
      <HeroSection
        onGetStarted={handleGetStarted}
        onExploreFeatures={handleExploreFeatures}
      />
    );

    expect(screen.getByText(/Breathe Better/i)).toBeInTheDocument();
    expect(screen.getByText(/Live Smarter/i)).toBeInTheDocument();

    const getStartedBtn = screen.getByText('Get Started Free');
    fireEvent.click(getStartedBtn);
    expect(handleGetStarted).toHaveBeenCalledTimes(1);

    const exploreBtn = screen.getByText('Explore Features');
    fireEvent.click(exploreBtn);
    expect(handleExploreFeatures).toHaveBeenCalledTimes(1);
  });

  it('renders FeaturesSection with core clean-air feature highlights', () => {
    const handleSelectFeature = vi.fn();
    render(<FeaturesSection onSelectFeature={handleSelectFeature} />);

    expect(screen.getByText(/Smart AQI Intelligence/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Personal Assistant/i)).toBeInTheDocument();
    expect(screen.getByText(/Daily Clean Air Planner/i)).toBeInTheDocument();
    expect(screen.getByText(/Indoor Air Quality Coach/i)).toBeInTheDocument();
  });

  it('renders HowItWorksSection showing the 4-step intelligence workflow', () => {
    render(<HowItWorksSection />);

    expect(screen.getByText(/How PavitraAir Transforms Your Daily Environment/i)).toBeInTheDocument();
    expect(screen.getByText('Understand Your Environment')).toBeInTheDocument();
    expect(screen.getByText('Take Action')).toBeInTheDocument();
    expect(screen.getByText('Measure Your Impact')).toBeInTheDocument();
  });

  it('renders WhyPavitraAirSection emphasizing severe winter smog and lifestyle interventions', () => {
    render(<WhyPavitraAirSection />);

    expect(screen.getByText('The Winter Smog Challenge')).toBeInTheDocument();
    expect(screen.getByText(/Why PavitraAir is Crucial/i)).toBeInTheDocument();
    expect(screen.getByText(/The Silent Health Burden/i)).toBeInTheDocument();
  });

  it('renders SustainabilitySection displaying transparent emission metrics', () => {
    render(<SustainabilitySection />);

    expect(screen.getByText('Community Climate Stewardship')).toBeInTheDocument();
    expect(screen.getByText('Active & Clean Commuting')).toBeInTheDocument();
  });

  it('renders LandingPage container integrating all sections and navigation', () => {
    const handleNavigate = vi.fn();
    render(<LandingPage onNavigate={handleNavigate} />);

    expect(screen.getByText('Breathe Better.')).toBeInTheDocument();
    expect(screen.getByText(/How PavitraAir Transforms/i)).toBeInTheDocument();
  });
});
