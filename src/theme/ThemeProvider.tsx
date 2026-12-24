import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useColorScheme } from 'react-native';
import {
  getKawalLook,
  setKawalLook,
  getThemePreference,
  setThemePreference,
} from '../data/repositories/themeRepo.ts';
import type { ThemePreference } from '../domain/theme.ts';
import { useMotion } from '../features/device/useMotion.ts';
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

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => getThemePreference());
  const [look, setLookState] = useState<KawalLook>(() => getKawalLook());
  const systemScheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const scheme = schemeFor(preference, systemScheme);
  const theme = useMemo(() => buildTheme(scheme, look), [scheme, look]);
  const motion = useMotion();

  const [fadeColor, setFadeColor] = useState<string | null>(null);
  const fadeOpacity = useRef(new Animated.Value(0)).current;
  const prevThemeRef = useRef<AppTheme>(theme);

  useEffect(() => {
    if (prevThemeRef.current === theme) return;
    const prevPaper = prevThemeRef.current.kawal.colors.bg;
    prevThemeRef.current = theme;

    const duration = motion.ms(theme.kawal.motion.fast);
    if (duration <= 0) {
      fadeOpacity.stopAnimation();
      fadeOpacity.setValue(0);
      setFadeColor(null);
      return;
    }

    setFadeColor(prevPaper);
    fadeOpacity.stopAnimation();
    fadeOpacity.setValue(0.85);
    Animated.timing(fadeOpacity, {
      toValue: 0,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setFadeColor(null);
    });
  }, [theme, motion, fadeOpacity]);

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
        {fadeColor !== null && (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFillObject,
              styles.fadeOverlay,
              { backgroundColor: fadeColor, opacity: fadeOpacity },
            ]}
          />
        )}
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
  fadeOverlay: {
    zIndex: 9999,
  },
});
