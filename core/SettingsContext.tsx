import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppLanguage } from '../engine/aiSafetyGuard';
import { AppTheme, ThemeMode, getTheme } from '../ui/theme';
import { getDatabase } from './database';

interface SettingsContextType {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  theme: AppTheme;
  autoSpeakVoice: boolean;
  setAutoSpeakVoice: (enabled: boolean) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const SETTINGS_KEY = 'app_user_settings_v1';

async function loadPersistedSettings(): Promise<Partial<{
  language: AppLanguage;
  themeMode: ThemeMode;
  autoSpeakVoice: boolean;
}>> {
  try {
    const db = await getDatabase();
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS app_session (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_session WHERE key = ?;',
      [SETTINGS_KEY]
    );
    if (!row?.value) return {};
    return JSON.parse(row.value);
  } catch {
    return {};
  }
}

async function savePersistedSettings(payload: {
  language: AppLanguage;
  themeMode: ThemeMode;
  autoSpeakVoice: boolean;
}): Promise<void> {
  try {
    const db = await getDatabase();
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS app_session (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
    await db.runAsync(
      'INSERT OR REPLACE INTO app_session (key, value) VALUES (?, ?);',
      [SETTINGS_KEY, JSON.stringify(payload)]
    );
  } catch {
    // Non-fatal in test/unsupported environments
  }
}

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');
  const [autoSpeakVoice, setAutoSpeakVoiceState] = useState<boolean>(true);

  useEffect(() => {
    loadPersistedSettings().then((saved) => {
      if (saved.language === 'en' || saved.language === 'hil' || saved.language === 'tl') {
        setLanguageState(saved.language);
      }
      if (saved.themeMode === 'light' || saved.themeMode === 'dark') {
        setThemeModeState(saved.themeMode);
      }
      if (typeof saved.autoSpeakVoice === 'boolean') {
        setAutoSpeakVoiceState(saved.autoSpeakVoice);
      }
    });
  }, []);

  const persist = (nextLang: AppLanguage, nextTheme: ThemeMode, nextAutoSpeak: boolean) => {
    void savePersistedSettings({
      language: nextLang,
      themeMode: nextTheme,
      autoSpeakVoice: nextAutoSpeak,
    });
  };

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    persist(lang, themeMode, autoSpeakVoice);
  };

  const toggleLanguage = () => {
    const next: AppLanguage = language === 'en' ? 'hil' : language === 'hil' ? 'tl' : 'en';
    setLanguage(next);
  };

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    persist(language, mode, autoSpeakVoice);
  };

  const setAutoSpeakVoice = (enabled: boolean) => {
    setAutoSpeakVoiceState(enabled);
    persist(language, themeMode, enabled);
  };

  const theme = useMemo(() => getTheme(themeMode), [themeMode]);

  return (
    <SettingsContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        themeMode,
        setThemeMode,
        theme,
        autoSpeakVoice,
        setAutoSpeakVoice,
      }}
    >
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
