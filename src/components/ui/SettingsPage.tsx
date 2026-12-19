import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';

export interface SettingsPageProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  /** Elemen overlay (mis. modal/alert) yang dirender di luar ScrollView. */
  overlay?: React.ReactNode;
}

/**
 * Kerangka halaman penuh untuk sub-menu Pengaturan.
 * Header (tombol kembali + judul + subjudul) meniru halaman Backup & Penyimpanan.
 */
export const SettingsPage: React.FC<SettingsPageProps> = ({
  title,
  subtitle,
  children,
  overlay,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View style={styles.backButtonContainer}>
            <View style={styles.backButtonShadow} />
            <Pressable
              onPress={() => router.back()}
              style={styles.backButton}
              accessibilityLabel={t('settings.back')}
            >
              <ArrowLeft size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </Pressable>
          </View>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>{title}</Text>
            {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
          </View>
        </View>
        <View style={styles.body}>{children}</View>
      </ScrollView>
      {overlay}
    </SafeAreaView>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.paper,
  },
  scrollContent: {
    paddingHorizontal: THEME.spacing.lg,
    paddingTop: THEME.spacing.lg,
    paddingBottom: THEME.spacing.xxl * 1.5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.md,
    marginBottom: THEME.spacing.lg,
  },
  backButtonContainer: {
    width: 44,
    height: 44,
    position: 'relative',
  },
  backButtonShadow: {
    position: 'absolute',
    top: 3,
    left: 3,
    width: 44,
    height: 44,
    backgroundColor: THEME.colors.shadow,
    borderRadius: THEME.shapes.radius.card,
  },
  backButton: {
    width: 44,
    height: 44,
    backgroundColor: THEME.colors.surfacePure,
    borderRadius: THEME.shapes.radius.card,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextGroup: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 18,
    lineHeight: 24,
    color: THEME.colors.ink,
    letterSpacing: -0.25,
  },
  headerSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: THEME.colors.stoneDeep,
    marginTop: 2,
  },
  body: {
    flexDirection: 'column',
    gap: THEME.spacing.lg,
  },
});
