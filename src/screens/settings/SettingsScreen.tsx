import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Palette,
  Languages,
  Bell,
  Calendar,
  Cloud,
  Info,
  ChevronRight,
  Cpu,
  Play,
} from 'lucide-react-native';
import { tutorialRepo } from '../../data/repositories/tutorialRepo.ts';
import { THEME } from '../../theme/tokens.ts';
import { PressableCard } from '../../components/ui/Card.tsx';
import { BRAND } from '../../config/brand.ts';
import { APP_VERSION } from '../../config/appVersion.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { getThemePreference } from '../../data/repositories/themeRepo.ts';
import { getLanguagePreference } from '../../data/repositories/languageRepo.ts';
import { getLastBackupMetadata } from '../../data/repositories/backupRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { getThemePreferenceLabel, getDeviceTierLabel } from '../../domain/settingsLabels.ts';
import { getLocaleTag } from '../../i18n/index.ts';
import { styles } from './settings.styles.ts';

interface SettingsMenuItem {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  route: string;
  /** Aksi khusus; bila ada dipakai menggantikan perpindahan ke `route`. */
  onPress?: () => void;
}

const ICON_PROPS = { size: 20, color: THEME.colors.ink, strokeWidth: 2.5 } as const;

export default function SettingsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { preference } = useDeviceTier();
  // Paksa render ulang saat layar kembali fokus agar subjudul ikut berubah setelah pilihan diubah.
  const [, setTick] = React.useState(0);
  useFocusEffect(
    React.useCallback(() => {
      setTick((t) => t + 1);
    }, [])
  );

  const lastBackupMeta = getLastBackupMetadata();
  const activeSemester = getSemestersFromDb().find((s) => s.isActive);

  const menuItems: SettingsMenuItem[] = [
    {
      id: 'performance',
      title: t('settings.performance'),
      subtitle: getDeviceTierLabel(preference),
      icon: <Cpu {...ICON_PROPS} />,
      route: '/settings/performance',
    },
    {
      id: 'appearance',
      title: t('settings.appearance'),
      subtitle: getThemePreferenceLabel(getThemePreference()),
      icon: <Palette {...ICON_PROPS} />,
      route: '/settings/appearance',
    },
    {
      id: 'language',
      title: t('settings.language'),
      subtitle: getLanguagePreference() === 'id' ? 'Bahasa Indonesia' : 'English',
      icon: <Languages {...ICON_PROPS} />,
      route: '/settings/language',
    },
    {
      id: 'notifications',
      title: t('settings.notifications'),
      subtitle: t('settings.notificationsSub'),
      icon: <Bell {...ICON_PROPS} />,
      route: '/settings/notifications',
    },
    {
      id: 'semester',
      title: t('settings.semester'),
      subtitle: activeSemester?.name ?? t('settings.noSemester'),
      icon: <Calendar {...ICON_PROPS} />,
      route: '/settings/semester',
    },
    {
      id: 'backup',
      title: t('settings.backup'),
      subtitle:
        lastBackupMeta.timestamp === 0
          ? t('settings.noBackup')
          : t('settings.lastBackup', {
              date: new Date(lastBackupMeta.timestamp).toLocaleDateString(getLocaleTag(), {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              }),
            }),
      icon: <Cloud {...ICON_PROPS} />,
      route: '/settings/backup',
    },
    {
      id: 'tutorial',
      title: t('settings.tutorial'),
      subtitle: t('settings.tutorialSub'),
      icon: <Play {...ICON_PROPS} />,
      route: '/(tabs)',
      onPress: () => {
        // Reset status; layout tab memulai tutorial saat Beranda tampil.
        tutorialRepo.resetTutorial();
        router.navigate('/(tabs)' as never);
      },
    },
    {
      id: 'about',
      title: t('settings.about'),
      subtitle: BRAND.appName,
      icon: <Info {...ICON_PROPS} />,
      route: '/settings/about',
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header Pengaturan */}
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
          <Text style={styles.headerTitle}>{t('settings.title').toUpperCase()}</Text>
        </View>

        {/* Menu Items */}
        <View style={styles.menuList}>
          {menuItems.map((item) => (
            <PressableCard
              key={item.id}
              backgroundColor={THEME.colors.surfacePure}
              style={styles.menuItemCard}
              onPress={item.onPress ?? (() => router.push(item.route as never))}
            >
              <View style={styles.menuItemInner}>
                <View style={styles.menuItemLeft}>
                  <View style={styles.menuIconBox}>{item.icon}</View>
                  <View style={styles.menuTextContainer}>
                    <Text style={styles.menuItemTitle}>{item.title}</Text>
                    <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                  </View>
                </View>
                <ChevronRight size={22} color={THEME.colors.ink} strokeWidth={2.5} />
              </View>
            </PressableCard>
          ))}
        </View>

        {/* Versi Aplikasi */}
        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>{t('settings.version', { version: APP_VERSION })}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
