import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTranslation } from 'react-i18next';
import { Sun, Moon, Smartphone, Check, RotateCcw } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import {
  DARK_VARIANT_IDS,
  LIGHT_VARIANT_IDS,
  normalizeHexColor,
  type DarkVariant,
  type LightVariant,
} from '../../../theme/scheme.ts';
import {
  ACCENT_PRESETS,
  DARK_VARIANTS,
  LIGHT_VARIANTS,
  computeContrastInk,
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
    customAccent,
    setPreference,
    setDarkVariant,
    setLightVariant,
    setCustomAccent,
  } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [hexInput, setHexInput] = useState(customAccent ?? '');
  const [hexError, setHexError] = useState<string | null>(null);

  useEffect(() => {
    setHexInput(customAccent ?? '');
    setHexError(null);
  }, [customAccent, theme.isDark]);

  const icons: Record<ThemePreference, React.ReactNode> = {
    LIGHT: <Sun size={18} color={preference === 'LIGHT' ? theme.colors.onPrimary : theme.colors.ink} strokeWidth={2.5} />,
    DARK: <Moon size={18} color={preference === 'DARK' ? theme.colors.onPrimary : theme.colors.ink} strokeWidth={2.5} />,
    SYSTEM: <Smartphone size={18} color={preference === 'SYSTEM' ? theme.colors.onPrimary : theme.colors.ink} strokeWidth={2.5} />,
  };

  const handleSelectMode = (next: ThemePreference) => {
    if (next === preference) return;
    setPreference(next);
  };

  const handleSelectDarkVariant = (next: DarkVariant) => {
    setCustomAccent(null);
    setDarkVariant(next);
  };

  const handleSelectLightVariant = (next: LightVariant) => {
    setCustomAccent(null);
    setLightVariant(next);
  };

  const handleApplyHex = () => {
    const normalized = normalizeHexColor(hexInput);
    if (!normalized) {
      setHexError(t('theme.invalidHex'));
      return;
    }
    setHexError(null);
    setCustomAccent(normalized);
  };

  return (
    <SettingsPage
      title={t('settings.appearance')}
      subtitle={t('settings.appearanceSub')}
    >
      <View style={styles.sectionHeaderTop}>
        <Text style={styles.sectionTitle}>{t('theme.modeTitle')}</Text>
      </View>

      <View style={styles.modeRow} accessibilityRole="radiogroup">
        {getThemePreferenceOptions().map((opt) => {
          const isSelected = preference === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => handleSelectMode(opt.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              style={[styles.modePill, isSelected && styles.modePillActive]}
            >
              {icons[opt.key]}
              <Text style={[styles.modePillText, isSelected && styles.modePillTextActive]} numberOfLines={1}>
                {opt.title}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {theme.isDark ? t('theme.darkStyleTitle') : t('theme.lightStyleTitle')}
        </Text>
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

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('theme.customAccentTitle')}</Text>
        <Text style={styles.sectionSubtitle}>{t('theme.customAccentSubtitle')}</Text>
      </View>

      <View style={styles.customCard}>
        <View style={styles.presetRow}>
          {ACCENT_PRESETS.map((hex) => {
            const isSelected = customAccent === hex;
            const checkInk = computeContrastInk(hex);
            return (
              <Pressable
                key={hex}
                onPress={() => {
                  setHexError(null);
                  setCustomAccent(hex);
                }}
                accessibilityRole="button"
                accessibilityLabel={hex}
                accessibilityState={{ selected: isSelected }}
                style={[
                  styles.presetSwatch,
                  { backgroundColor: hex },
                  isSelected && styles.presetSwatchActive,
                ]}
              >
                {isSelected && <Check size={14} color={checkInk} strokeWidth={3} />}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.hexRow}>
          <View style={[styles.hexPreview, { backgroundColor: theme.colors.primary }]} />
          <TextInput
            value={hexInput}
            onChangeText={(txt) => {
              setHexInput(txt);
              if (hexError) setHexError(null);
            }}
            placeholder={t('theme.customHexPlaceholder')}
            placeholderTextColor={theme.colors.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={7}
            style={styles.hexInput}
            onSubmitEditing={handleApplyHex}
          />
          <Pressable style={styles.applyBtn} onPress={handleApplyHex} accessibilityRole="button">
            <Text style={styles.applyBtnText}>{t('theme.applyAccent')}</Text>
          </Pressable>
        </View>

        {hexError && <Text style={styles.hexError}>{hexError}</Text>}

        {customAccent !== null && (
          <Pressable
            style={styles.resetBtn}
            onPress={() => {
              setHexError(null);
              setCustomAccent(null);
            }}
            accessibilityRole="button"
          >
            <RotateCcw size={13} color={theme.colors.ink} strokeWidth={2.5} />
            <Text style={styles.resetBtnText}>{t('theme.resetAccent')}</Text>
          </Pressable>
        )}
      </View>
    </SettingsPage>
  );
}

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
    sectionHeaderTop: {
      marginBottom: -THEME.spacing.xs,
    },
    modeRow: {
      flexDirection: 'row',
      gap: 8,
    },
    modePill: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 12,
      paddingHorizontal: 8,
      borderRadius: THEME.shapes.radius.card,
      borderWidth: THEME.shapes.border.width,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.surfacePure,
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    modePillActive: {
      backgroundColor: THEME.colors.primary,
    },
    modePillText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 13,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    modePillTextActive: {
      color: THEME.colors.onPrimary,
      fontWeight: '800',
    },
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
    customCard: {
      backgroundColor: THEME.colors.surfacePure,
      borderWidth: THEME.shapes.border.width,
      borderColor: THEME.colors.line,
      borderRadius: THEME.shapes.radius.card,
      padding: 14,
      gap: 12,
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    presetRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    presetSwatch: {
      width: 34,
      height: 34,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    presetSwatchActive: {
      transform: [{ translateX: -1 }, { translateY: -1 }],
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    hexRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    hexPreview: {
      width: 36,
      height: 38,
      borderRadius: THEME.shapes.radius.input,
      borderWidth: 2,
      borderColor: THEME.colors.line,
    },
    hexInput: {
      flex: 1,
      height: 38,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      borderRadius: THEME.shapes.radius.input,
      backgroundColor: THEME.colors.surface,
      paddingHorizontal: 10,
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 13,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    applyBtn: {
      height: 38,
      paddingHorizontal: 14,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      borderRadius: THEME.shapes.radius.input,
      backgroundColor: THEME.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    applyBtnText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 13,
      fontWeight: '800',
      color: THEME.colors.onPrimary,
    },
    hexError: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      color: THEME.colors.coralInk,
    },
    resetBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 8,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      borderRadius: THEME.shapes.radius.input,
      backgroundColor: THEME.colors.surface,
    },
    resetBtnText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 12,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
  });
