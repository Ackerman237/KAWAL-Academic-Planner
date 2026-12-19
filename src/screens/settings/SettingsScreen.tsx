import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Palette,
  Languages,
  Bell,
  AlarmClock,
  Calendar,
  Info,
  ChevronRight,
  Cpu,
  Volume2,
  Play,
  Archive,
} from 'lucide-react-native';
import { tutorialRepo } from '../../data/repositories/tutorialRepo.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { Card } from '../../components/ui/Card.tsx';
import { UpdateDot } from '../../components/ui/UpdateDot.tsx';
import { useAvailableUpdate } from '../../features/update/updateStore.ts';
import { BRAND } from '../../config/brand.ts';
import { APP_VERSION } from '../../config/appVersion.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { getThemePreference } from '../../data/repositories/themeRepo.ts';
import { getLanguagePreference } from '../../data/repositories/languageRepo.ts';
import { getSoundPackPreference } from '../../data/repositories/soundRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { getTaskArchivePreference } from '../../data/repositories/taskArchiveRepo.ts';
import { getThemePreferenceLabel, getDeviceTierLabel } from '../../domain/settingsLabels.ts';
import { createStyles } from './settings.styles.ts';

interface SettingsMenuItem {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  route: string;
  /** Aksi khusus; bila ada dipakai menggantikan perpindahan ke `route`. */
  onPress?: () => void;
}

/** Urutan kategori: yang paling sering dipakai di atas, bantuan/info di bawah. */
const SECTION_ORDER = ['academic', 'reminders', 'display', 'info'] as const;

export default function SettingsScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const ICON_PROPS = { size: 20, color: THEME.colors.ink, strokeWidth: 2.5 } as const;
  const router = useRouter();
  const { t } = useTranslation();
  const hasUpdate = useAvailableUpdate() !== null;
  const { preference } = useDeviceTier();
  // Paksa render ulang saat layar kembali fokus agar subjudul ikut berubah setelah pilihan diubah.
  const [, setTick] = React.useState(0);
  useFocusEffect(
    React.useCallback(() => {
      setTick((t) => t + 1);
    }, [])
  );

  const activeSemester = getSemestersFromDb().find((s) => s.isActive);

  const sections: { key: string; title: string; items: SettingsMenuItem[] }[] = [
    {
      key: 'display',
      title: t('settings.sections.display'),
      items: [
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
          id: 'sound',
          title: t('settings.sound'),
          subtitle: t(`sound.${getSoundPackPreference()}`),
          icon: <Volume2 {...ICON_PROPS} />,
          route: '/settings/sound',
        },
        {
          id: 'performance',
          title: t('settings.performance'),
          subtitle: getDeviceTierLabel(preference),
          icon: <Cpu {...ICON_PROPS} />,
          route: '/settings/performance',
        },
      ],
    },
    {
      key: 'reminders',
      title: t('settings.sections.reminders'),
      items: [
        {
          id: 'notifications',
          title: t('settings.notifications'),
          subtitle: t('settings.notificationsSub'),
          icon: <Bell {...ICON_PROPS} />,
          route: '/settings/notifications',
        },
        {
          id: 'alarmSound',
          title: t('settings.alarmSound'),
          subtitle: t('settings.alarmSoundSub'),
          icon: <AlarmClock {...ICON_PROPS} />,
          route: '/settings/alarm-sound',
        },
      ],
    },
    {
      key: 'academic',
      title: t('settings.sections.academic'),
      items: [
        {
          id: 'semester',
          title: t('settings.semester'),
          subtitle: activeSemester?.name ?? t('settings.noSemester'),
          icon: <Calendar {...ICON_PROPS} />,
          route: '/settings/semester',
        },
        {
          id: 'taskArchive',
          title: t('settings.taskArchive'),
          subtitle: t(`taskArchive.options.${getTaskArchivePreference()}.title`),
          icon: <Archive {...ICON_PROPS} />,
          route: '/settings/task-archive',
        },
      ],
    },
    {
      key: 'info',
      title: t('settings.sections.info'),
      items: [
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
      ],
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

        {/* Menu Items per Kategori */}
        <View style={styles.sectionsWrap}>
          {SECTION_ORDER.map((key) => sections.find((s) => s.key === key)!).map((sec) => (
            <View key={sec.key} style={styles.sectionBlock}>
              <Text style={styles.sectionLabel}>{sec.title}</Text>
              <Card backgroundColor={THEME.colors.surfacePure} style={styles.groupCard}>
                {sec.items.map((item, index) => (
                  <Pressable
                    key={item.id}
                    style={({ pressed }) => [
                      styles.menuRow,
                      index > 0 && styles.menuRowDivider,
                      pressed && styles.menuRowPressed,
                    ]}
                    onPress={item.onPress ?? (() => router.push(item.route as never))}
                    accessibilityRole="button"
                    accessibilityLabel={item.title}
                  >
                    <View style={styles.menuIconBox}>
                      {item.icon}
                      {item.id === 'about' && hasUpdate && <UpdateDot />}
                    </View>
                    <View style={styles.menuTextContainer}>
                      <Text style={styles.menuItemTitle}>{item.title}</Text>
                      <Text style={styles.menuItemSubtitle} numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                    </View>
                    <ChevronRight size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                  </Pressable>
                ))}
              </Card>
            </View>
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
