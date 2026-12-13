import 'vitest-axe/extend-expect';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { Logo } from '@/shared/components/Logo';
import { Navbar } from '@/shared/components/Navbar';
import { Footer } from '@/shared/components/Footer';
import { DemoBadge } from '@/shared/components/DemoBadge';
import { AqiCard } from '@/features/dashboard/aqi/components/AqiCard';
import { WeatherCard } from '@/features/dashboard/components/WeatherCard';
import { DailyInsightCard } from '@/features/dashboard/components/DailyInsightCard';
import { CleanAirGoalsCard } from '@/features/dashboard/components/CleanAirGoalsCard';
import { PollutionAlertBanner } from '@/features/dashboard/components/PollutionAlertBanner';
import { WeeklyAqiChart } from '@/features/dashboard/aqi/components/WeeklyAqiChart';
import { AirQualityData, CleanAirGoal, WeeklyAqiPoint } from '@/shared/types';

describe('WCAG 2.1 AA Automated Accessibility Suite (Axe Core)', () => {
  it('Logo component passes Axe validation', async () => {
    const { container: staticLogo } = render(<Logo size="md" showTagline={true} />);
    expect(await axe(staticLogo)).toHaveNoViolations();

    const { container: clickableLogo } = render(<Logo size="md" onClick={vi.fn()} />);
    expect(await axe(clickableLogo)).toHaveNoViolations();
  });

  it('Navbar and Footer pass Axe validation', async () => {
    const { container: navContainer } = render(
      <Navbar onNavigate={vi.fn()} currentView="landing" />
    );
    expect(await axe(navContainer)).toHaveNoViolations();

    const { container: footerContainer } = render(
      <Footer onNavigate={vi.fn()} />
    );
    expect(await axe(footerContainer)).toHaveNoViolations();
  });

  it('DemoBadge component passes Axe validation', async () => {
    const { container } = render(<DemoBadge label="Demo Simulation Mode" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('AqiCard passes Axe validation with valid telemetry', async () => {
    const mockAqi: AirQualityData = {
      location: 'Ahmedabad',
      latitude: 23.0225,
      longitude: 72.5714,
      aqi: 142,
      aqi_system: 'US AQI',
      aqi_system_disclaimer: 'Calculated according to US EPA AQI standards.',
      category: 'Unhealthy for Sensitive Groups',
      pm25: 52.0,
      pm10: 88.0,
      so2: 12.0,
      no2: 34.0,
      ozone: 45.0,
      co: 1.1,
      recorded_at: new Date().toISOString(),
      is_demo: false,
      data_source: 'Copernicus Atmospheric Model',
      data_type: 'atmospheric_model_estimate',
      attribution: 'Open-Meteo',
    };

    const { container } = render(<AqiCard data={mockAqi} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('WeatherCard passes Axe validation', async () => {
    const { container } = render(
      <WeatherCard
        temperature={24.5}
        humidity={58}
        windSpeed={8.2}
        windCompass="SSW"
        weatherDescription="Mainly Clear"
        recordedAt={new Date().toISOString()}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('DailyInsightCard passes Axe validation', async () => {
    const { container } = render(
      <DailyInsightCard
        aqi={142}
        category="Unhealthy for Sensitive Groups"
        pm25={52.0}
        insight="Ground-level particulates will remain elevated until 10:30 AM. Opt for indoor morning fitness."
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('CleanAirGoalsCard passes Axe validation', async () => {
    const mockGoals: CleanAirGoal[] = [
      { id: '1', title: 'Check daily AQI forecast', completed: true, category: 'routine' },
      { id: '2', title: 'Equip N95 respirator for scooter commute', completed: false, category: 'travel' },
    ];

    const { container } = render(
      <CleanAirGoalsCard initialGoals={mockGoals} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('PollutionAlertBanner passes Axe validation', async () => {
    const { container } = render(
      <PollutionAlertBanner
        aqi={320}
        category="Hazardous"
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('WeeklyAqiChart passes Axe validation with tabular screen reader fallback', async () => {
    const mockData: WeeklyAqiPoint[] = [
      { day: 'Mon', time: '09:00', aqi: 180, pm25: 85, pm10: 140, category: 'Unhealthy', isForecast: false },
      { day: 'Mon', time: '12:00', aqi: 155, pm25: 65, pm10: 110, category: 'Unhealthy', isForecast: false },
      { day: 'Tue', time: '09:00', aqi: 140, pm25: 52, pm10: 95, category: 'Unhealthy for Sensitive Groups', isForecast: true },
    ];

    const { container } = render(
      <WeeklyAqiChart data={mockData} dataSource="Copernicus CAMS" />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
