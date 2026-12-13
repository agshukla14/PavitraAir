import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AqiCard } from '@/features/dashboard/aqi/components/AqiCard';
import { WeatherCard } from '@/features/dashboard/components/WeatherCard';
import { PollutionAlertBanner } from '@/features/dashboard/components/PollutionAlertBanner';
import { LocationSearchModal } from '@/features/dashboard/components/LocationSearchModal';
import { getCategoryFromAqi, AQI_CATEGORY_META } from '@/shared/utils/aqi';
import { AirQualityData, LocationItem } from '@/shared/types';
import { api } from '@/api';

describe('1. US AQI Category and Interpretation Logic', () => {
  it('correctly maps US AQI values to EPA categories', () => {
    expect(getCategoryFromAqi(30)).toBe('Good');
    expect(getCategoryFromAqi(75)).toBe('Moderate');
    expect(getCategoryFromAqi(130)).toBe('Unhealthy for Sensitive Groups');
    expect(getCategoryFromAqi(180)).toBe('Unhealthy');
    expect(getCategoryFromAqi(260)).toBe('Very Unhealthy');
    expect(getCategoryFromAqi(380)).toBe('Hazardous');
    expect(getCategoryFromAqi(null)).toBe('Data Unavailable');
  });

  it('provides distinct alert text for each AQI tier', () => {
    expect(AQI_CATEGORY_META['Good'].alert).toContain('good');
    expect(AQI_CATEGORY_META['Unhealthy for Sensitive Groups'].alert).toContain('exertion');
    expect(AQI_CATEGORY_META['Unhealthy'].alert).toContain('exposure');
    expect(AQI_CATEGORY_META['Hazardous'].alert).toContain('guidance');
  });
});

describe('2. AqiCard Component', () => {
  const sampleData: AirQualityData = {
    location: 'Ahmedabad, Gujarat, India',
    latitude: 23.0225,
    longitude: 72.5714,
    aqi: 126,
    aqi_system: 'US AQI',
    aqi_system_disclaimer: 'Calculated according to US EPA AQI standards.',
    category: 'Unhealthy for Sensitive Groups',
    pm25: 39.6,
    pm10: 45.4,
    co: 410.0,
    no2: 24.5,
    so2: 12.0,
    ozone: 30.0,
    temperature: 28.0,
    humidity: 50.0,
    wind_speed: 7.5,
    recorded_at: '2026-11-18T16:00:00Z',
    is_demo: false,
    data_source: 'Open-Meteo Air Quality API (Copernicus / CAMS / NOAA)',
    data_type: 'atmospheric_model_estimate',
    attribution: 'Air quality data by Open-Meteo.com',
  };

  it('renders US AQI index with explicit US AQI designation', () => {
    render(<AqiCard data={sampleData} />);
    expect(screen.getByText('126')).toBeInTheDocument();
    expect(screen.getAllByText(/US AQI/i).length).toBeGreaterThan(0);
    expect(screen.getByText('Unhealthy for Sensitive Groups')).toBeInTheDocument();
  });

  it('displays independent pollutant concentrations with correct units', () => {
    render(<AqiCard data={sampleData} />);
    expect(screen.getByText('39.6')).toBeInTheDocument();
    expect(screen.getByText('45.4')).toBeInTheDocument();
    expect(screen.getAllByText(/µg\/m³/i).length).toBeGreaterThan(0);
  });

  it('displays transparent data source and disclaimer', () => {
    render(<AqiCard data={sampleData} />);
    expect(screen.getByText(/Open-Meteo Air Quality API/i)).toBeInTheDocument();
    expect(screen.getByText(/US EPA AQI standard/i)).toBeInTheDocument();
  });
});

describe('3. WeatherCard Component', () => {
  it('renders temperature, humidity, and wind vector cleanly', () => {
    render(
      <WeatherCard
        temperature={28.0}
        apparentTemperature={27.5}
        humidity={52.0}
        windSpeed={7.5}
        windDirection={65}
        windCompass="ENE"
        weatherDescription="Clear Sky"
        dataSource="Open-Meteo Weather Forecast API"
      />
    );

    expect(screen.getByText('28°C')).toBeInTheDocument();
    expect(screen.getByText('Feels like 27.5°C')).toBeInTheDocument();
    expect(screen.getByText('52%')).toBeInTheDocument();
    expect(screen.getByText('7.5 km/h')).toBeInTheDocument();
    expect(screen.getByText('ENE')).toBeInTheDocument();
    expect(screen.getByText('Clear Sky')).toBeInTheDocument();
  });
});

describe('4. PollutionAlertBanner Component', () => {
  it('displays proper category alert text', () => {
    render(<PollutionAlertBanner category="Unhealthy" aqi={175} />);
    expect(screen.getByText(/Pollution Alert • US AQI 175 \(Unhealthy\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Reduce outdoor exposure/i)).toBeInTheDocument();
  });
});

describe('5. LocationSearchModal Component', () => {
  const mockCities: LocationItem[] = [
    {
      name: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      country_code: 'IN',
      latitude: 28.6139,
      longitude: 77.2090,
      display_name: 'New Delhi, Delhi, India',
    },
    {
      name: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India',
      country_code: 'IN',
      latitude: 23.0225,
      longitude: 72.5714,
      display_name: 'Ahmedabad, Gujarat, India',
    },
  ];

  beforeEach(() => {
    vi.spyOn(api, 'getDefaultLocations').mockResolvedValue({
      success: true,
      message: 'OK',
      data: mockCities,
    });
  });

  it('renders standard Indian cities and triggers selection', async () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();

    render(
      <LocationSearchModal
        isOpen={true}
        onClose={onClose}
        onSelectLocation={onSelect}
        currentLocationName="New Delhi"
      />
    );

    expect(screen.getByText('Select Monitoring Location')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Search city/i)).toBeInTheDocument();
    expect(screen.getByText(/Use My Current Location/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Ahmedabad')).toBeInTheDocument();
    });
  });

  it('handles Geolocation permission denial gracefully', async () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();

    const mockGeolocation = {
      getCurrentPosition: vi.fn((_success, error) => {
        error({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
      }),
    };

    Object.defineProperty(navigator, 'geolocation', {
      value: mockGeolocation,
      configurable: true,
      writable: true,
    });

    render(
      <LocationSearchModal
        isOpen={true}
        onClose={onClose}
        onSelectLocation={onSelect}
        currentLocationName="New Delhi"
      />
    );

    const geoButton = screen.getByText(/Use My Current Location/i);
    fireEvent.click(geoButton);

    await waitFor(() => {
      expect(screen.getByText(/Location permission was denied/i)).toBeInTheDocument();
    });
  });
});
