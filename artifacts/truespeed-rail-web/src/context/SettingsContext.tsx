import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { SpeedUnit } from '@/types/gps';

const LS_KEY = 'live-speed-tracker-settings';

interface Settings {
  speedUnit: SpeedUnit;
  autoStartTracking: boolean;
}

const DEFAULTS: Settings = {
  speedUnit: 'kmh',
  autoStartTracking: false,
};

function load(): Settings {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULTS;
}

interface SettingsContextValue extends Settings {
  setSpeedUnit: (u: SpeedUnit) => void;
  setAutoStart: (v: boolean) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>');
  return ctx;
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);

  const persist = useCallback((next: Settings) => {
    setSettings(next);
    localStorage.setItem(LS_KEY, JSON.stringify(next));
  }, []);

  const setSpeedUnit = useCallback((speedUnit: SpeedUnit) => {
    setSettings((s) => { const n = { ...s, speedUnit }; localStorage.setItem(LS_KEY, JSON.stringify(n)); return n; });
  }, []);

  const setAutoStart = useCallback((autoStartTracking: boolean) => {
    setSettings((s) => { const n = { ...s, autoStartTracking }; localStorage.setItem(LS_KEY, JSON.stringify(n)); return n; });
  }, []);

  const resetSettings = useCallback(() => persist(DEFAULTS), [persist]);

  // Sync to localStorage whenever settings change from another tab
  useEffect(() => {
    const handler = () => setSettings(load());
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  return (
    <SettingsContext.Provider value={{ ...settings, setSpeedUnit, setAutoStart, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}
