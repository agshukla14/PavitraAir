import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CleanAirGoalsCard } from '@/features/dashboard/components/CleanAirGoalsCard';
import { DailyInsightCard } from '@/features/dashboard/components/DailyInsightCard';
import { PollutionAlertBanner } from '@/features/dashboard/components/PollutionAlertBanner';
import { WeeklyAqiChart } from '@/features/dashboard/aqi/components/WeeklyAqiChart';
import { WeatherCard } from '@/features/dashboard/components/WeatherCard';
import { CleanAirGoal, WeeklyAqiPoint } from '@/shared/types';

describe('Dashboard Auxiliary Cards & Widgets Suite', () => {
  it('renders CleanAirGoalsCard and handles goal completion toggle', () => {
    const mockGoals: CleanAirGoal[] = [
      {
        id: 'goal-1',
        title: 'Check Morning AQI',
        category: 'outdoor_safety',
        completed: false,
      },
      {
        id: 'goal-2',
        title: 'Run HEPA Purifier in Bedroom',
        category: 'indoor_air',
        completed: true,
      },
    ];

    render(<CleanAirGoalsCard initialGoals={mockGoals} />);

    expect(screen.getByText("Today's Clean Air Goals")).toBeInTheDocument();
    expect(screen.getByText('Check Morning AQI')).toBeInTheDocument();
    expect(screen.getByText('Run HEPA Purifier in Bedroom')).toBeInTheDocument();

    const toggleButton = screen.getByText('Check Morning AQI').closest('div');
    if (toggleButton) {
      fireEvent.click(toggleButton);
    }
  });

  it('renders DailyInsightCard with computed atmospheric narrative', () => {
    render(
      <DailyInsightCard
        aqi={320}
        category="Hazardous"
        pm25={280.5}
        windSpeed={4.2}
        insight="CRITICAL SMOG ALERT: Ground inversion is trapping particulate matter."
      />
    );

    expect(screen.getByText(/Air Quality Intelligence & Atmospheric Guidance/i)).toBeInTheDocument();
    expect(screen.getByText(/CRITICAL SMOG ALERT/i)).toBeInTheDocument();
    expect(screen.getByText(/Health Guidance/i)).toBeInTheDocument();
  });

  it('renders PollutionAlertBanner across different air quality tiers and toggles details', () => {
    const mockCaqmGrap = {
      is_active: true,
      stage_name: 'Stage IV (Severe+)',
      category: 'Severe+',
      stage_number: 4,
      title: 'GRAP Stage IV Emergency Measures',
      summary: 'Prohibition on non-essential diesel vehicles and construction.',
      key_restrictions: ['Ban on diesel commercial vehicles BS-IV and below', 'Closure of brick kilns'],
      advisory_for_citizens: ['Children and elderly should stay indoors'],
    };
    const mockDiurnal = {
      morning_inversion_window: {
        window: '06:00 - 09:00',
        description: 'Severe morning inversion traps particulate matter close to the ground.',
      },
      safest_exercise_window: {
        window: '13:00 - 16:00',
        description: 'Solar heating lifts the ground inversion layer.',
      },
      school_commute_advisory: {
        window: '07:30 - 08:30',
        description: 'Peak morning school transit exposure.',
      },
      evening_peak_window: {
        window: '18:00 - 21:00',
        description: 'Evening traffic combined with shallow boundary layer.',
      },
    };

    const { rerender } = render(
      <PollutionAlertBanner
        category="Hazardous"
        aqi={380}
        caqmGrap={mockCaqmGrap as any}
        diurnalWindows={mockDiurnal as any}
      />
    );
    expect(screen.getByText(/Hazardous/i)).toBeInTheDocument();
    expect(screen.getByText(/380/)).toBeInTheDocument();

    // Toggle details accordion
    const toggleBtn = screen.getByRole('button', { name: /CAQM & Smog Timing/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByText('GRAP Stage IV Emergency Measures')).toBeInTheDocument();
    expect(screen.getByText(/Severe morning inversion traps particulate matter/i)).toBeInTheDocument();

    // Toggle back closed
    fireEvent.click(toggleBtn);

    rerender(<PollutionAlertBanner category="Moderate" aqi={75} />);
    expect(screen.getByText(/Moderate/i)).toBeInTheDocument();
    expect(screen.getByText(/75/)).toBeInTheDocument();

    rerender(<PollutionAlertBanner category="Good" aqi={35} />);
    expect(screen.getAllByText(/Good/i)[0]).toBeInTheDocument();

    rerender(<PollutionAlertBanner category="Very Unhealthy" aqi={250} />);
    expect(screen.getByText(/Very Unhealthy/i)).toBeInTheDocument();
  });

  it('renders WeeklyAqiChart with filter buttons', () => {
    const mockTimelineData: WeeklyAqiPoint[] = [
      { day: 'Mon', time: '10:00', aqi: 120, category: 'Unhealthy for Sensitive Groups', pm25: 45, pm10: 80, isForecast: false },
      { day: 'Mon', time: '11:00', aqi: 135, category: 'Unhealthy for Sensitive Groups', pm25: 50, pm10: 90, isForecast: false },
      { day: 'Mon', time: '12:00', aqi: 160, category: 'Unhealthy', pm25: 75, pm10: 120, isForecast: true },
    ];

    render(<WeeklyAqiChart data={mockTimelineData} />);

    expect(screen.getByText(/Pollution Timeline & Trends/i)).toBeInTheDocument();
    expect(screen.getByText('All Timeline')).toBeInTheDocument();
    expect(screen.getByText('Recent Past')).toBeInTheDocument();
    expect(screen.getByText('Upcoming Forecast')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Recent Past'));
    fireEvent.click(screen.getByText('Upcoming Forecast'));
    fireEvent.click(screen.getByText('All Timeline'));

    // Toggle table view
    const tableBtn = screen.getByRole('button', { name: /Table View/i });
    fireEvent.click(tableBtn);
    expect(screen.getAllByRole('table').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /Show Chart/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show Chart/i }));
  });

  it('renders WeatherCard with meteorological metrics', () => {
    render(
      <WeatherCard
        temperature={21.4}
        apparentTemperature={20.1}
        humidity={62}
        windSpeed={8.5}
        windCompass="WNW"
        weatherDescription="Dense Fog & Haze"
      />
    );

    expect(screen.getByText(/21.4/)).toBeInTheDocument();
    expect(screen.getByText(/62%/)).toBeInTheDocument();
    expect(screen.getByText(/8.5 km\/h/)).toBeInTheDocument();
    expect(screen.getByText(/WNW/)).toBeInTheDocument();
    expect(screen.getByText(/Dense Fog & Haze/i)).toBeInTheDocument();
  });
});
