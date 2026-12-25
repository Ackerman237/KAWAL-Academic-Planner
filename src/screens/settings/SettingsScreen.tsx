import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  AlarmClock,
  Archive,
  Bell,
  Calendar,
  CircleHelp,
  CloudUpload,
  Cpu,
  Languages,
  LayoutGrid,
  Palette,
  Volume2,
  type LucideIcon,
} from 'lucide-react-native';
import { AppMenuRow } from '../../components/ui/kawal/AppMenuRow.tsx';
import { AppTopBar } from '../../components/ui/kawal/AppTopBar.tsx';
import { useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { APP_VERSION } from '../../config/appVersion.ts';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { getLanguagePreference } from '../../data/repositories/languageRepo.ts';
import { getSoundPackPreference } from '../../data/repositories/soundRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { getTaskArchivePreference } from '../../data/repositories/taskArchiveRepo.ts';
import { getLastBackupMetadata } from '../../data/repositories/backupRepo.ts';
import { getDeviceTierLabel } from '../../domain/settingsLabels.ts';
import { getLocaleTag } from '../../i18n/index.ts';
import { createStyles } from './settings.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

interface SettingsRow {
  id: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onPress: () => void;
}

export default function SettingsScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();
  const { preference } = useDeviceTier();
  const [, setTick] = React.useState(0);
  useFocusEffect(
    React.useCallback(() => {
      setTick((tick) => tick + 1);
    }, [])
  );

  const activeSemester = getSemestersFromDb().find((s) => s.isActive);
  const { timestamp } = getLastBackupMetadata();
  const lastBackup =
    timestamp === 0
      ? t('settings.noBackup')
      : t('settings.lastBackup', {
          date: new Date(timestamp).toLocaleDateString(getLocaleTag(), {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
        });

  const open = (route: string) => () => router.push(route as never);

  // Dikelompokkan menurut keperluan (keputusan pemilik, menggantikan urutan frame 31:1345).
  // Tentang hanya ada di kartu profil, supaya tidak dobel dan pembaruan cepat dicapai (keputusan pemilik).
  const groups: { id: string; rows: SettingsRow[] }[] = [
    {
      id: 'academic',
      rows: [
        {
          id: 'semester',
          icon: Calendar,
          title: t('settings.semester'),
          subtitle: activeSemester?.name ?? t('settings.noSemester'),
          onPress: open('/settings/semester'),
        },
        {
          id: 'taskArchive',
          icon: Archive,
          title: t('settings.taskArchive'),
          subtitle: t(`taskArchive.options.${getTaskArchivePreference()}.title`),
          onPress: open('/settings/task-archive'),
        },
      ],
    },
    {
      id: 'reminders',
      rows: [
        {
          id: 'notifications',
          icon: Bell,
          title: t('settings.notificationsShort'),
          subtitle: t('settings.notificationsShortSub'),
          onPress: open('/settings/notifications'),
        },
        {
          id: 'alarmSound',
          icon: AlarmClock,
          title: t('settings.alarmSound'),
          subtitle: t('settings.alarmSoundSub'),
          onPress: open('/settings/alarm-sound'),
        },
        {
          id: 'sound',
          icon: Volume2,
          title: t('settings.sound'),
          subtitle: t(`sound.${getSoundPackPreference()}`),
          onPress: open('/settings/sound'),
        },
      ],
    },
    {
      id: 'appearance',
      rows: [
        {
          id: 'appearance',
          icon: Palette,
          title: t('settings.appearance'),
          subtitle: t('settings.appearanceSub'),
          onPress: open('/settings/appearance'),
        },
        {
          id: 'widgets',
          icon: LayoutGrid,
          title: t('widget.title'),
          subtitle: t('widget.settingsSub'),
          onPress: open('/settings/widgets'),
        },
        {
          id: 'language',
          icon: Languages,
          title: t('settings.language'),
          subtitle: t(`language.options.${getLanguagePreference()}.title`),
          onPress: open('/settings/language'),
        },
        {
          id: 'performance',
          icon: Cpu,
          title: t('settings.performance'),
          subtitle: getDeviceTierLabel(preference),
          onPress: open('/settings/performance'),
        },
      ],
    },
    {
      id: 'data',
      rows: [
        {
          id: 'backup',
          icon: CloudUpload,
          title: t('settings.backup'),
          subtitle: lastBackup,
          onPress: open('/settings/backup'),
        },
        {
          id: 'help',
          icon: CircleHelp,
          title: t('settings.help'),
          subtitle: t('settings.helpSub'),
          onPress: open('/settings/help'),
        },
      ],
    },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('settings.title')} onBack={() => router.back()} backLabel={t('settings.back')} />
        {groups.map((group) => (
          <View key={group.id} style={styles.group}>
            <Text style={styles.groupLabel} accessibilityRole="header">
              {t(`settings.groups.${group.id}`)}
            </Text>
            <View style={styles.card}>
              {group.rows.map(({ id, ...row }, index) => (
                <View key={id} style={index > 0 && styles.divider}>
                  <AppMenuRow {...row} grouped />
                </View>
              ))}
            </View>
          </View>
        ))}
        <View style={styles.version}>
          <Text style={styles.versionText}>{t('settings.version', { version: APP_VERSION })}</Text>
        </View>
      </FadeScrollView>
    </SafeAreaView>
  );
}
