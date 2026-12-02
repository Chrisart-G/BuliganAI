import React, { createContext, useContext, useState } from 'react';
import { AppLanguage } from '../engine/aiSafetyGuard';

interface SettingsContextType {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<AppLanguage>('en');

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'hil' : prev === 'hil' ? 'tl' : 'en'));
  };

  return (
    <SettingsContext.Provider value={{ language, setLanguage, toggleLanguage }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return ctx;
};
