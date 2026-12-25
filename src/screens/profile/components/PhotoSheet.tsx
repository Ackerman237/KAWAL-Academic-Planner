import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Camera, Image as ImageIcon, Trash2, User, X } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { PhotoSource } from '../../../features/profile/photo.ts';
import { createStyles } from '../profile.styles.ts';
import { ProfileRow } from './ProfileRow.tsx';

interface PhotoSheetProps {
  visible: boolean;
  hasPhoto: boolean;
  onClose: () => void;
  onChoose: (source: PhotoSource) => void;
  onRemove: () => void;
}

/** Lembar "Foto profil" (31:1231). */
export function PhotoSheet({ visible, hasPhoto, onClose, onChoose, onRemove }: PhotoSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, profileData } = useTheme().theme.kawal;
  const { t } = useTranslation();
  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('actions.cancel')}
      title={t('profile.photo')}
      headerRight={
        <Pressable onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel={t('actions.cancel')} hitSlop={8}>
          <X size={profileData.icon} color={colors.text} strokeWidth={2} />
        </Pressable>
      }
    >
      <ProfileRow icon={Camera} title={t('profile.takePhoto')} value={t('profile.takePhotoSub')} onPress={() => onChoose('camera')} />
      <ProfileRow icon={ImageIcon} title={t('profile.gallery')} value={t('profile.gallerySub')} onPress={() => onChoose('gallery')} />
      <ProfileRow icon={User} title={t('profile.useInitial')} value={t('profile.useInitialSub')} onPress={onRemove} />
      {hasPhoto && (
        <Pressable onPress={onRemove} style={styles.remove} accessibilityRole="button">
          <Trash2 size={profileData.icon} color={colors.danger} strokeWidth={2} />
          <Text style={styles.removeText}>{t('profile.removePhoto')}</Text>
        </Pressable>
      )}
    </AppSheet>
  );
}
