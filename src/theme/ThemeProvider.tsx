import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import {
  getKawalLook,
  setKawalLook,
  getThemePreference,
  setThemePreference,
} from '../data/repositories/themeRepo.ts';
import type { ThemePreference } from '../domain/theme.ts';
import { schemeFor, type ColorScheme } from './scheme.ts';
import { DEFAULT_KAWAL_LOOK, type KawalLook } from './look.ts';
import { buildTheme, type AppTheme } from './tokens.ts';

const DEFAULT_LIGHT_THEME = buildTheme('light');

export interface ThemeContextValue {
  theme: AppTheme;
  scheme: ColorScheme;
  preference: ThemePreference;
  look: KawalLook;
  setLook: (patch: Partial<KawalLook>) => void;
  setPreference: (next: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_LIGHT_THEME,
  scheme: 'light',
  preference: 'LIGHT',
  look: DEFAULT_KAWAL_LOOK,
  setLook: () => {},
  setPreference: () => {},
});

// Tema diganti seketika, tanpa selubung transisi: selubung warna lama terlihat sebagai kedipan.
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => getThemePreference());
  const [look, setLookState] = useState<KawalLook>(() => getKawalLook());
  const systemScheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const scheme = schemeFor(preference, systemScheme);
  const theme = useMemo(() => buildTheme(scheme, look), [scheme, look]);
  const setLook = useCallback(
    (patch: Partial<KawalLook>) => {
      const next = { ...look, ...patch };
      setKawalLook(next);
      setLookState(next);
    },
    [look]
  );

  const setPreference = useCallback((next: ThemePreference) => {
    setThemePreference(next);
    setPreferenceState(next);
  }, []);

  const value = useMemo(
    () => ({ theme, scheme, preference, look, setLook, setPreference }),
    [theme, scheme, preference, look, setLook, setPreference]
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[styles.root, { backgroundColor: theme.kawal.colors.bg }]}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export function useThemedStyles<T>(factory: (theme: AppTheme) => T): T {
  const { theme } = useTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
