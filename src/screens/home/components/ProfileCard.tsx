import React from 'react';
import { Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Bell, Camera, ChevronRight, CloudUpload, Info, Settings, Sparkles, User } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { BRAND } from '../../../config/brand.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { modalAnimation } from '../../../features/device/motion.ts';
import { AppAvatar } from '../../../components/ui/kawal/AppAvatar.tsx';
import { AppAvatarFrame, useFrameReach } from '../../../components/ui/kawal/AppAvatarFrame.tsx';
import { PROFILE_FIELDS, filledCount, type Profile } from '../../../domain/profile.ts';
import { createStyles } from './profileCard.styles.ts';

export type ProfileRoute = '/profile' | '/profile?photo=1' | '/avatar-frame' | '/settings' | '/settings/notifications' | '/settings/backup' | '/settings/about';

interface ProfileCardProps {
  visible: boolean;
  semesterName: string | undefined;
  profile: Profile;
  hasUpdate: boolean;
  onClose: () => void;
  onOpen: (route: ProfileRoute) => void;
}

/** Kartu di bawah avatar Beranda (15:662, 22:6621). */
export function ProfileCard({ visible, semesterName, profile: person, hasUpdate, onClose, onOpen }: ProfileCardProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, home, profile, space } = theme.kawal;
  const reach = useFrameReach(profile.avatar);

  const name = person.fullName || person.nickname;
  const filled = filledCount(person);
  const complete = filled === PROFILE_FIELDS.length;
  const items = [
    // Sesudah lengkap, pintu masuknya baris tetap di paling atas (23:6958).
    ...(complete ? [{ route: '/profile', icon: User, label: t('profile.title'), dot: false } as const] : []),
    { route: '/settings', icon: Settings, label: t('settings.title'), dot: false },
    { route: '/settings/notifications', icon: Bell, label: t('settings.notificationsShort'), dot: false },
    { route: '/settings/backup', icon: CloudUpload, label: t('profileCard.backup'), dot: false },
    { route: '/settings/about', icon: Info, label: t('profileCard.about', { app: BRAND.appName }), dot: hasUpdate },
  ] as const;

  // Posisi mengikuti hero Beranda, yang menambah jarak atas pada layar berponi tinggi.
  const top = Math.max(home.heroTop, insets.top + space.s16) + profile.offsetTop;

  return (
    <Modal visible={visible} transparent animationType={modalAnimation('fade')} statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={t('profileCard.close')} />
      <View style={[styles.card, { top }]}>
        <View style={styles.identity}>
          <View style={{ marginTop: Math.max(0, reach.top - space.s12), marginBottom: reach.bottom }}>
          <AppAvatarFrame size={profile.avatar}>
              <View style={styles.avatar}>
                <AppAvatar profile={person} size={profile.avatar} color={colors.onPrimary} />
              </View>
            </AppAvatarFrame>
          </View>
          {name !== '' && <Text style={styles.name} numberOfLines={2}>{name}</Text>}
          <Text style={styles.semester} numberOfLines={1}>
            {person.semester !== null
              ? t('profile.studentSemester', {
                  number: person.semester,
                  context: person.stage === 'college' ? undefined : 'school',
                  stage: person.stage.toUpperCase(),
                })
              : (semesterName ?? t('settings.noSemester'))}
          </Text>
          <View style={styles.photoRow}>
            <Pressable onPress={() => onOpen('/profile?photo=1')} style={styles.photoButton} accessibilityRole="button">
              <Camera size={profile.photoIcon} color={colors.primary} strokeWidth={2} />
              <Text style={styles.photoText}>{t('profile.changePhoto')}</Text>
            </Pressable>
            <Pressable onPress={() => onOpen('/avatar-frame')} style={styles.photoButton} accessibilityRole="button">
              <Sparkles size={profile.photoIcon} color={colors.primary} strokeWidth={2} />
              <Text style={styles.photoText}>{t('frames.button')}</Text>
            </Pressable>
          </View>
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
        {!complete && (
          <Pressable onPress={() => onOpen('/profile')} style={styles.banner} accessibilityRole="button">
            <View style={styles.bannerBody}>
              <Text style={styles.itemLabel}>{t('profile.banner')}</Text>
              <Text style={styles.semester}>{t('profile.bannerCount', { filled, total: PROFILE_FIELDS.length })}</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${(filled / PROFILE_FIELDS.length) * 100}%` }]} />
              </View>
            </View>
            <View style={styles.bannerDot} />
            <ChevronRight size={profile.icon} color={colors.primary} strokeWidth={2} />
          </Pressable>
        )}
      </View>
    </Modal>
  );
}
