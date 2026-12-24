import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useColorScheme } from 'react-native';
import {
  getKawalLook,
  setKawalLook,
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
import { DEFAULT_KAWAL_LOOK, type KawalLook } from './look.ts';
import { buildTheme, type AppTheme } from './tokens.ts';

const DEFAULT_LIGHT_THEME = buildTheme('light', 'GEIST', 'IVORY');

export interface ThemeContextValue {
  theme: AppTheme;
  scheme: ColorScheme;
  preference: ThemePreference;
  darkVariant: DarkVariant;
  lightVariant: LightVariant;
  customAccent: string | null;
  look: KawalLook;
  setLook: (patch: Partial<KawalLook>) => void;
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
  look: DEFAULT_KAWAL_LOOK,
  setLook: () => {},
  setPreference: () => {},
  setDarkVariant: () => {},
  setLightVariant: () => {},
  setCustomAccent: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => getThemePreference());
  const [darkVariant, setDarkVariantState] = useState<DarkVariant>(() => getDarkVariantPreference());
  const [lightVariant, setLightVariantState] = useState<LightVariant>(() => getLightVariantPreference());
  const [customAccentLight, setCustomAccentLight] = useState<string | null>(() => getCustomAccentPreference('light'));
  const [customAccentDark, setCustomAccentDark] = useState<string | null>(() => getCustomAccentPreference('dark'));
  const [look, setLookState] = useState<KawalLook>(() => getKawalLook());
  const systemScheme: ColorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const scheme = schemeFor(preference, systemScheme);
  const customAccent = scheme === 'dark' ? customAccentDark : customAccentLight;
  const theme = useMemo(
    () => buildTheme(scheme, darkVariant, lightVariant, customAccent, look),
    [scheme, darkVariant, lightVariant, customAccent, look]
  );
  const motion = useMotion();

  const [fadeColor, setFadeColor] = useState<string | null>(null);
  const fadeOpacity = useRef(new Animated.Value(0)).current;
  const prevThemeRef = useRef<AppTheme>(theme);

  useEffect(() => {
    if (prevThemeRef.current === theme) return;
    const prevPaper = prevThemeRef.current.kawal.colors.bg;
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
      look,
      setLook,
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
      look,
      setLook,
      setPreference,
      setDarkVariant,
      setLightVariant,
      setCustomAccent,
    ]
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
