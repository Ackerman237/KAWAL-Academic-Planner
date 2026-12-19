import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useColorScheme } from 'react-native';
import {
  getThemePreference,
  setThemePreference,
  getDarkVariantPreference,
  setDarkVariantPreference,
  getLightVariantPreference,
  setLightVariantPreference,
} from '../data/repositories/themeRepo.ts';
import type { ThemePreference } from '../domain/theme.ts';
import { useMotion } from '../features/device/useMotion.ts';
import { isMinimalVariant, schemeFor, type ColorScheme, type DarkVariant, type LightVariant } from './scheme.ts';
import { buildTheme, type AppTheme } from './tokens.ts';

const LIGHT_THEMES: Record<LightVariant, AppTheme> = {
  IVORY: buildTheme('light', 'GEIST', 'IVORY'),
  SNOW: buildTheme('light', 'GEIST', 'SNOW'),
  SAGE: buildTheme('light', 'GEIST', 'SAGE'),
  MONO_LIGHT: buildTheme('light', 'GEIST', 'MONO_LIGHT'),
};

const DARK_THEMES: Record<DarkVariant, AppTheme> = {
  GEIST: buildTheme('dark', 'GEIST'),
  OLED: buildTheme('dark', 'OLED'),
  ZINC: buildTheme('dark', 'ZINC'),
  MONO: buildTheme('dark', 'MONO'),
};

export interface ThemeContextValue {
  theme: AppTheme;
  scheme: ColorScheme;
  preference: ThemePreference;
  darkVariant: DarkVariant;
  lightVariant: LightVariant;
  /** true di semua tema selain default neo-brutalism. */
  isMinimal: boolean;
  setPreference: (next: ThemePreference) => void;
  setDarkVariant: (next: DarkVariant) => void;
  setLightVariant: (next: LightVariant) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: LIGHT_THEMES.IVORY,
  scheme: 'light',
  preference: 'LIGHT',
  darkVariant: 'GEIST',
  lightVariant: 'IVORY',
  isMinimal: false,
  setPreference: () => {},
  setDarkVariant: () => {},
  setLightVariant: () => {},
});

/**
 * Penyedia tema reaktif aplikasi.
 * Mendukung Terang (4 varian), Gelap (4 varian), dan Ikuti Sistem (`useColorScheme`).
 * Transisi ganti skema/varian memakai fade overlay singkat (native driver).
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => getThemePreference());
  const [darkVariant, setDarkVariantState] = useState<DarkVariant>(() => getDarkVariantPreference());
  const [lightVariant, setLightVariantState] = useState<LightVariant>(() => getLightVariantPreference());
  const systemScheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const scheme = schemeFor(preference, systemScheme);
  const theme = scheme === 'dark' ? DARK_THEMES[darkVariant] : LIGHT_THEMES[lightVariant];
  const motion = useMotion();

  const [fadeColor, setFadeColor] = useState<string | null>(null);
  const fadeOpacity = useRef(new Animated.Value(0)).current;
  const prevThemeRef = useRef<AppTheme>(theme);

  useEffect(() => {
    if (prevThemeRef.current === theme) return;
    const prevPaper = prevThemeRef.current.colors.paper;
    prevThemeRef.current = theme;

    const duration = motion.ms(theme.motion.duration.fast);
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

  const setPreference = useCallback((next: ThemePreference) => {
    setThemePreference(next);
    setPreferenceState(next);
  }, []);

  const setDarkVariant = useCallback((next: DarkVariant) => {
    setDarkVariantPreference(next);
    setDarkVariantState(next);
  }, []);

  const setLightVariant = useCallback((next: LightVariant) => {
    setLightVariantPreference(next);
    setLightVariantState(next);
  }, []);

  const value = useMemo(
    () => ({
      theme,
      scheme,
      preference,
      darkVariant,
      lightVariant,
      isMinimal: isMinimalVariant(scheme, lightVariant, darkVariant),
      setPreference,
      setDarkVariant,
      setLightVariant,
    }),
    [theme, scheme, preference, darkVariant, lightVariant, setPreference, setDarkVariant, setLightVariant]
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[styles.root, { backgroundColor: theme.colors.paper }]}>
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

/** Menghitung StyleSheet dari `theme` aktif dan hanya membuat ulang saat skema berganti. */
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
