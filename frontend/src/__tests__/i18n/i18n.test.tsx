import 'vitest-axe/extend-expect';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { axe } from 'vitest-axe';
import React from 'react';
import { I18nProvider, useI18n } from '@/context/I18nContext';
import { LanguageSwitcher } from '@/shared/components/LanguageSwitcher';
import { DemoBadge } from '@/shared/components/DemoBadge';
import { Footer } from '@/shared/components/Footer';
import { SettingsTabsHeader } from '@/features/dashboard/settings/components/SettingsTabsHeader';
import {
  getLocaleTag,
  translateAqiCategory,
  getTranslatedAqiMeta,
  translateModeKey,
} from '@/i18n/helpers';

const TestConsumer: React.FC = () => {
  const { language, t, setLanguage } = useI18n();
  return (
    <div>
      <span data-testid="current-lang">{language}</span>
      <span data-testid="trans-home">{t('nav.home')}</span>
      <span data-testid="trans-grap">{t('grap.stage1')}</span>
      <span data-testid="trans-fallback">{t('nonexistent.key', 'Default Text')}</span>
      <button onClick={() => setLanguage('hi')}>Switch to Hindi</button>
      <button onClick={() => setLanguage('gu')}>Switch to Gujarati</button>
      <button onClick={() => setLanguage('en')}>Switch to English</button>
      <LanguageSwitcher />
    </div>
  );
};

describe('I18n Context and LanguageSwitcher Suite', () => {
  it('defaults to English and allows switching to Hindi and Gujarati', async () => {
    render(
      <I18nProvider>
        <TestConsumer />
      </I18nProvider>
    );

    expect(screen.getByTestId('current-lang')).toHaveTextContent('en');
    expect(screen.getByTestId('trans-home')).toHaveTextContent('Home');
    expect(document.documentElement.lang).toBe('en');

    // Switch to Hindi
    fireEvent.click(screen.getByText('Switch to Hindi'));
    expect(screen.getByTestId('current-lang')).toHaveTextContent('hi');
    expect(document.documentElement.lang).toBe('hi');
    await waitFor(() => {
      expect(screen.getByTestId('trans-home')).toHaveTextContent('होम');
      expect(screen.getByTestId('trans-grap').textContent).toContain('ग्रैप चरण I');
    });

    // Switch to Gujarati
    fireEvent.click(screen.getByText('Switch to Gujarati'));
    expect(screen.getByTestId('current-lang')).toHaveTextContent('gu');
    expect(document.documentElement.lang).toBe('gu');
    await waitFor(() => {
      expect(screen.getByTestId('trans-home')).toHaveTextContent('હોમ');
      expect(screen.getByTestId('trans-grap').textContent).toContain('GRAP તબક્કો I');
    });

    // Fallback for missing keys
    expect(screen.getByTestId('trans-fallback')).toHaveTextContent('Default Text');
  });

  it('LanguageSwitcher passes Axe accessibility checks', async () => {
    const { container } = render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('clicking HI and GU translates non-sidebar app sections cleanly', async () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
        <DemoBadge />
        <SettingsTabsHeader
          activeTab="profile"
          setActiveTab={() => {}}
          successMessage={null}
          errorMessage={null}
        />
        <Footer onNavigate={() => {}} />
      </I18nProvider>
    );

    expect(screen.getByText('Demo Data')).toBeInTheDocument();
    expect(screen.getByText('Account & Lifestyle Settings')).toBeInTheDocument();
    expect(screen.getByText('Dedicated to Clean Air & Net Zero')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /हिंदी/i }));
    await waitFor(() => {
      expect(screen.getByText('डेमो डेटा')).toBeInTheDocument();
      expect(screen.getByText('खाता और जीवनशैली सेटिंग्स')).toBeInTheDocument();
      expect(screen.getByText('स्वच्छ वायु और नेट ज़ीरो के लिए समर्पित')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /ગુજરાતી/i }));
    await waitFor(() => {
      expect(screen.getByText('ડેમો ડેટા')).toBeInTheDocument();
      expect(screen.getByText('ખાતું અને જીવનશૈલી સેટિંગ્સ')).toBeInTheDocument();
      expect(screen.getByText('સ્વચ્છ વાયુ અને નેટ ઝીરો માટે સમર્પિત')).toBeInTheDocument();
    });
  });

  it('i18n helper functions map locales, AQI metadata, and mode keys cleanly', () => {
    expect(getLocaleTag('en')).toBe('en-US');
    expect(getLocaleTag('hi')).toBe('hi-IN');
    expect(getLocaleTag('gu')).toBe('gu-IN');

    const identityT = (key: string, fallback?: string | Record<string, string | number>) =>
      typeof fallback === 'string' ? fallback : key;

    expect(translateAqiCategory(undefined, identityT)).toBe('');
    expect(translateAqiCategory('Good', identityT)).toBe('Good');
    expect(translateAqiCategory('UnknownCat', identityT)).toBe('UnknownCat');

    const goodMeta = getTranslatedAqiMeta('Good', identityT);
    expect(goodMeta.category).toBe('Good');
    expect(goodMeta.color).toBeTruthy();

    expect(translateModeKey(undefined, identityT, 'N/A')).toBe('N/A');
    expect(translateModeKey(undefined, identityT)).toBe('');
    expect(translateModeKey('electric_car', identityT)).toBe('electric car');
  });
});
