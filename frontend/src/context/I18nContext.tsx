import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import enCatalog from '../i18n/locales/en.json';
import { api } from '@/api';

export type SupportedLanguage = 'en' | 'hi' | 'gu';

interface I18nContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (
    key: string,
    defaultValueOrParams?: string | Record<string, string | number>,
    params?: Record<string, string | number>
  ) => string;
}

const I18N_STORAGE_KEY = 'pavitraair_lang_pref';

export const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLangState] = useState<SupportedLanguage>(() => {
    try {
      const saved = (sessionStorage.getItem(I18N_STORAGE_KEY) || localStorage.getItem(I18N_STORAGE_KEY)) as SupportedLanguage | null;
      if (saved && (saved === 'en' || saved === 'hi' || saved === 'gu')) {
        return saved;
      }
    } catch {
      // Storage unavailable
    }
    return 'en';
  });

  const [catalogs, setCatalogs] = useState<Record<SupportedLanguage, Record<string, string>>>({
    en: enCatalog as Record<string, string>,
    hi: {},
    gu: {},
  });

  useEffect(() => {
    document.documentElement.lang = language;
    api.setLanguage(language);

    if (language === 'hi' && Object.keys(catalogs.hi).length === 0) {
      import('../i18n/locales/hi.json').then((mod) => {
        setCatalogs((prev) => ({ ...prev, hi: mod.default || mod }));
      });
    } else if (language === 'gu' && Object.keys(catalogs.gu).length === 0) {
      import('../i18n/locales/gu.json').then((mod) => {
        setCatalogs((prev) => ({ ...prev, gu: mod.default || mod }));
      });
    }
  }, [language, catalogs.hi, catalogs.gu]);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setLangState(lang);
    try {
      sessionStorage.setItem(I18N_STORAGE_KEY, lang);
      localStorage.setItem(I18N_STORAGE_KEY, lang);
    } catch {
      // Storage unavailable
    }
    document.documentElement.lang = lang;
    api.setLanguage(lang);
  }, []);

  const t = useCallback(
    (
      key: string,
      defaultValueOrParams?: string | Record<string, string | number>,
      paramsArg?: Record<string, string | number>
    ): string => {
      let defaultValue: string | undefined;
      let params: Record<string, string | number> | undefined;

      if (typeof defaultValueOrParams === 'object' && defaultValueOrParams !== null) {
        params = defaultValueOrParams;
      } else {
        defaultValue = defaultValueOrParams;
        params = paramsArg;
      }

      const activeCatalog = catalogs[language];
      let rawText = (activeCatalog && activeCatalog[key]) || catalogs.en[key] || defaultValue || key;

      if (params && typeof rawText === 'string') {
        Object.entries(params).forEach(([paramKey, paramVal]) => {
          rawText = rawText.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramVal));
        });
      }

      return rawText;
    },
    [language, catalogs]
  );

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
};

const defaultI18nContext: I18nContextType = {
  language: 'en',
  setLanguage: () => {},
  t: (
    key: string,
    defaultValueOrParams?: string | Record<string, string | number>,
    paramsArg?: Record<string, string | number>
  ) => {
    let defaultValue: string | undefined;
    let params: Record<string, string | number> | undefined;

    if (typeof defaultValueOrParams === 'object' && defaultValueOrParams !== null) {
      params = defaultValueOrParams;
    } else {
      defaultValue = defaultValueOrParams;
      params = paramsArg;
    }

    let raw = (enCatalog as Record<string, string>)[key] || defaultValue || key;
    if (params && typeof raw === 'string') {
      Object.entries(params).forEach(([paramKey, paramVal]) => {
        raw = raw.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramVal));
      });
    }
    return raw;
  },
};

export const useI18n = (): I18nContextType => {
  const context = useContext(I18nContext);
  return context || defaultI18nContext;
};
