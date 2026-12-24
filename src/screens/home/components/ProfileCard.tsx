import React from 'react';
import { Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Bell, CloudUpload, Info, Settings, User } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { BRAND } from '../../../config/brand.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from './profileCard.styles.ts';

export type ProfileRoute = '/settings' | '/settings/notifications' | '/settings/backup' | '/settings/about';

interface ProfileCardProps {
  visible: boolean;
  semesterName: string | undefined;
  hasUpdate: boolean;
  onClose: () => void;
  onOpen: (route: ProfileRoute) => void;
}

/** Kartu di bawah avatar Beranda (15:662). Identitas dan foto menyusul di tahap 4.2. */
export function ProfileCard({ visible, semesterName, hasUpdate, onClose, onOpen }: ProfileCardProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, home, profile, space } = theme.kawal;

  const items = [
    { route: '/settings', icon: Settings, label: t('settings.title'), dot: hasUpdate },
    { route: '/settings/notifications', icon: Bell, label: t('settings.notificationsShort'), dot: false },
    { route: '/settings/backup', icon: CloudUpload, label: t('profileCard.backup'), dot: false },
    { route: '/settings/about', icon: Info, label: t('profileCard.about', { app: BRAND.appName }), dot: false },
  ] as const;

  // Posisi mengikuti hero Beranda, yang menambah jarak atas pada layar berponi tinggi.
  const top = Math.max(home.heroTop, insets.top + space.s16) + profile.offsetTop;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={t('profileCard.close')} />
      <View style={[styles.card, { top }]}>
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <User size={profile.avatarIcon} color={colors.onPrimary} strokeWidth={2} />
          </View>
          <Text style={styles.semester} numberOfLines={1}>
            {semesterName ?? t('settings.noSemester')}
          </Text>
        </View>
        <View style={styles.menu}>
          {items.map(({ route, icon: Icon, label, dot }) => (
            <Pressable key={route} onPress={() => onOpen(route)} accessibilityRole="button" style={styles.item}>
              <Icon size={profile.icon} color={colors.primary} strokeWidth={2} />
              <Text style={styles.itemLabel}>{label}</Text>
              {dot && <View style={styles.dot} />}
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}
