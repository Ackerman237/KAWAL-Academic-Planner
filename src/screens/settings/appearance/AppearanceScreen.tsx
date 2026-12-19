import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Sun, Moon, Smartphone } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import {
  DARK_VARIANT_IDS,
  LIGHT_VARIANT_IDS,
  type DarkVariant,
  type LightVariant,
} from '../../../theme/scheme.ts';
import {
  DARK_VARIANTS,
  LIGHT_VARIANTS,
  type AppTheme,
  type ColorPalette,
} from '../../../theme/tokens.ts';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { OptionCard } from '../../../components/ui/OptionCard.tsx';
import { getThemePreferenceOptions } from '../../../domain/settingsLabels.ts';
import type { ThemePreference } from '../../../domain/theme.ts';

function PaletteSwatch({ palette }: { palette: ColorPalette }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.swatchGrid}>
      <View style={[styles.swatchDot, { backgroundColor: palette.paper, borderColor: palette.line }]} />
      <View style={[styles.swatchDot, { backgroundColor: palette.primary, borderColor: palette.line }]} />
      <View style={[styles.swatchDot, { backgroundColor: palette.coral, borderColor: palette.line }]} />
      <View style={[styles.swatchDot, { backgroundColor: palette.mint, borderColor: palette.line }]} />
    </View>
  );
}

export default function AppearanceScreen() {
  const {
    theme,
    preference,
    darkVariant,
    lightVariant,
    setPreference,
    setDarkVariant,
    setLightVariant,
  } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();

  const icons: Record<ThemePreference, React.ReactNode> = {
    LIGHT: <Sun size={20} color={theme.colors.ink} strokeWidth={2.5} />,
    DARK: <Moon size={20} color={theme.colors.ink} strokeWidth={2.5} />,
    SYSTEM: <Smartphone size={20} color={theme.colors.ink} strokeWidth={2.5} />,
  };

  const handleSelectMode = (next: ThemePreference) => {
    if (next === preference) return;
    setPreference(next);
  };

  const handleSelectDarkVariant = (next: DarkVariant) => {
    setDarkVariant(next);
  };

  const handleSelectLightVariant = (next: LightVariant) => {
    setLightVariant(next);
  };

  return (
    <SettingsPage
      title={t('settings.appearance')}
      subtitle={t('settings.appearanceSub')}
    >
      {getThemePreferenceOptions().map((opt) => (
        <OptionCard
          key={opt.key}
          title={opt.title}
          subtitle={opt.subtitle}
          icon={icons[opt.key]}
          selected={preference === opt.key}
          onPress={() => handleSelectMode(opt.key)}
        />
      ))}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('theme.darkStyleTitle')}</Text>
        <Text style={styles.sectionSubtitle}>{t('theme.darkStyleSubtitle')}</Text>
      </View>

      {theme.isDark
        ? DARK_VARIANT_IDS.map((variant) => (
            <OptionCard
              key={variant}
              title={t(`theme.variants.${variant}.title`)}
              subtitle={t(`theme.variants.${variant}.subtitle`)}
              icon={<PaletteSwatch palette={DARK_VARIANTS[variant]} />}
              selected={darkVariant === variant}
              onPress={() => handleSelectDarkVariant(variant)}
            />
          ))
        : LIGHT_VARIANT_IDS.map((variant) => (
            <OptionCard
              key={variant}
              title={t(`theme.lightVariants.${variant}.title`)}
              subtitle={t(`theme.lightVariants.${variant}.subtitle`)}
              icon={<PaletteSwatch palette={LIGHT_VARIANTS[variant]} />}
              selected={lightVariant === variant}
              onPress={() => handleSelectLightVariant(variant)}
            />
          ))}
    </SettingsPage>
  );
}

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
    sectionHeader: {
      marginTop: THEME.spacing.md,
      marginBottom: -THEME.spacing.xs,
      gap: 2,
    },
    sectionTitle: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 15,
      lineHeight: 20,
      color: THEME.colors.ink,
    },
    sectionSubtitle: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      lineHeight: 16,
      color: THEME.colors.stoneDeep,
    },
    swatchGrid: {
      width: 24,
      height: 24,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    swatchDot: {
      width: 10,
      height: 10,
      borderRadius: 3,
      borderWidth: 1.5,
    },
  });
