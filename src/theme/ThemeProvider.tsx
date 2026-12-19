import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useColorScheme } from 'react-native';
import {
  getThemePreference,
  setThemePreference,
  getDarkVariantPreference,
  setDarkVariantPreference,
  getLightVariantPreference,
  setLightVariantPreference,
  getCustomAccentPreference,
  setCustomAccentPreference,
} from '../data/repositories/themeRepo.ts';
import type { ThemePreference } from '../domain/theme.ts';
import { useMotion } from '../features/device/useMotion.ts';
import { normalizeHexColor, schemeFor, type ColorScheme, type DarkVariant, type LightVariant } from './scheme.ts';
import { buildTheme, type AppTheme } from './tokens.ts';

const DEFAULT_LIGHT_THEME = buildTheme('light', 'GEIST', 'IVORY');

export interface ThemeContextValue {
  theme: AppTheme;
  scheme: ColorScheme;
  preference: ThemePreference;
  darkVariant: DarkVariant;
  lightVariant: LightVariant;
  customAccent: string | null;
  setPreference: (next: ThemePreference) => void;
  setDarkVariant: (next: DarkVariant) => void;
  setLightVariant: (next: LightVariant) => void;
  setCustomAccent: (hex: string | null) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_LIGHT_THEME,
  scheme: 'light',
  preference: 'LIGHT',
  darkVariant: 'GEIST',
  lightVariant: 'IVORY',
  customAccent: null,
  setPreference: () => {},
  setDarkVariant: () => {},
  setLightVariant: () => {},
  setCustomAccent: () => {},
});

/**
 * Penyedia tema reaktif aplikasi.
 * Mendukung Terang (4 varian), Gelap (4 varian), Ikuti Sistem (`useColorScheme`), serta aksen warna kustom.
 * Transisi ganti skema/varian memakai fade overlay singkat (native driver).
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => getThemePreference());
  const [darkVariant, setDarkVariantState] = useState<DarkVariant>(() => getDarkVariantPreference());
  const [lightVariant, setLightVariantState] = useState<LightVariant>(() => getLightVariantPreference());
  const [customAccentLight, setCustomAccentLight] = useState<string | null>(() => getCustomAccentPreference('light'));
  const [customAccentDark, setCustomAccentDark] = useState<string | null>(() => getCustomAccentPreference('dark'));
  const systemScheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const scheme = schemeFor(preference, systemScheme);
  const customAccent = scheme === 'dark' ? customAccentDark : customAccentLight;
  const theme = useMemo(
    () => buildTheme(scheme, darkVariant, lightVariant, customAccent),
    [scheme, darkVariant, lightVariant, customAccent]
  );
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

  const setCustomAccent = useCallback(
    (hex: string | null) => {
      const normalized = normalizeHexColor(hex);
      setCustomAccentPreference(scheme, normalized);
      if (scheme === 'dark') {
        setCustomAccentDark(normalized);
      } else {
        setCustomAccentLight(normalized);
      }
    },
    [scheme]
  );

  const value = useMemo(
    () => ({
      theme,
      scheme,
      preference,
      darkVariant,
      lightVariant,
      customAccent,
      setPreference,
      setDarkVariant,
      setLightVariant,
      setCustomAccent,
    }),
    [
      theme,
      scheme,
      preference,
      darkVariant,
      lightVariant,
      customAccent,
      setPreference,
      setDarkVariant,
      setLightVariant,
      setCustomAccent,
    ]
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
