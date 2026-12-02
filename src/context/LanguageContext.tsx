import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppLanguage, BuyerTranslationKey, buyerText, formatETB } from '../constants/i18n';
import { settings } from '../db/database';

type LanguageContextValue = {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<void>;
  t: (key: BuyerTranslationKey) => string;
  formatETB: (amount: number) => string;
};
const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('en');
  useEffect(() => {
    let active = true;
    settings.get('language').then((saved) => {
      if (active && (saved === 'en' || saved === 'am' || saved === 'om')) setLanguageState(saved);
    }).catch((error) => console.warn('Could not load language setting', error));
    return () => { active = false; };
  }, []);
  const setLanguage = async (next: AppLanguage) => {
    setLanguageState(next);
    try { await settings.set('language', next); }
    catch (error) { console.warn('Could not save language setting', error); }
  };
  const value = useMemo(() => ({ language, setLanguage, t: (key: BuyerTranslationKey) => buyerText(language, key), formatETB }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage must be used within LanguageProvider');
  return value;
}
