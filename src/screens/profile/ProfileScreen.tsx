import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  GraduationCap,
  Hash,
  PencilLine,
  School,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { showToast } from '../../features/feedback/toast.ts';
import { choosePhoto, removePhoto, type PhotoSource } from '../../features/profile/photo.ts';
import { getProfile } from '../../data/repositories/profileRepo.ts';
import { PROFILE_FIELDS, filledCount, isFilled, type ProfileField } from '../../domain/profile.ts';
import { PhotoSheet } from './components/PhotoSheet.tsx';
import { ProfileRow } from './components/ProfileRow.tsx';
import { createStyles } from './profile.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

const ICONS: Record<ProfileField, LucideIcon> = {
  nickname: User,
  semester: GraduationCap,
  fullName: PencilLine,
  campus: School,
  major: BookOpen,
  studentId: Hash,
  photo: Camera,
};

/** "Lengkapi data diri" (22:6742) dan "Data diri" (23:6880): satu layar, dua keadaan. */
export default function ProfileScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, profileData } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ photo?: string }>();
  const [profile, setProfile] = useState(getProfile);
  const [photoOpen, setPhotoOpen] = useState(params.photo === '1');

  useFocusEffect(useCallback(() => setProfile(getProfile()), []));

  const filled = filledCount(profile);
  const complete = filled === PROFILE_FIELDS.length;
  const context = profile.stage === 'college' ? undefined : 'school';

  const value = (field: ProfileField) => {
    if (!isFilled(profile, field)) return t(field === 'photo' ? 'profile.initialOnly' : 'profile.empty');
    if (field === 'photo') return t('profile.photoSet');
    if (field === 'semester') {
      return t('profile.studentSemester', { number: profile.semester, context, stage: profile.stage.toUpperCase() });
    }
    return profile[field];
  };

  const right = (field: ProfileField) => {
    if (complete) return <ChevronRight size={profileData.icon} color={colors.textMuted} strokeWidth={2} />;
    if (isFilled(profile, field)) {
      return (
        <View style={styles.check}>
          <Check size={profileData.checkIcon} color={colors.onPrimary} strokeWidth={3} />
        </View>
      );
    }
    return (
      <View style={styles.fillButton}>
        <Text style={styles.fillText}>{t('profile.fill')}</Text>
      </View>
    );
  };

  const open = (field: ProfileField) => {
    if (field === 'photo') setPhotoOpen(true);
    else router.push({ pathname: '/profile/[field]', params: { field } });
  };

  const choose = async (source: PhotoSource) => {
    setPhotoOpen(false);
    try {
      if ((await choosePhoto(source)) === 'denied') showToast(t('profile.cameraDenied'), 'alert');
    } catch {
      showToast(t('profile.photoFailed'), 'alert');
    }
    setProfile(getProfile());
  };

  const remove = async () => {
    setPhotoOpen(false);
    await removePhoto();
    setProfile(getProfile());
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel={t('actions.back')}
        >
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          {t(complete ? 'profile.title' : 'profile.completeTitle')}
        </Text>
        {complete ? (
          <View style={styles.completeChip}>
            <Check size={profileData.checkIcon} color={colors.primary} strokeWidth={2.5} />
            <Text style={styles.completeText}>{t('profile.allFilled')}</Text>
          </View>
        ) : (
          <View style={styles.progress}>
            <Text style={styles.progressTitle}>{t('profile.progress', { filled, total: PROFILE_FIELDS.length })}</Text>
            <Text style={styles.progressBody}>{t('profile.progressBody')}</Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${(filled / PROFILE_FIELDS.length) * 100}%` }]} />
            </View>
          </View>
        )}
        {PROFILE_FIELDS.map((field) => (
          <ProfileRow
            key={field}
            icon={ICONS[field]}
            title={t(`profile.fields.${field}`, { context })}
            value={value(field) as string}
            filled={isFilled(profile, field)}
            right={right(field)}
            onPress={() => open(field)}
          />
        ))}
        {complete && <Text style={styles.hint}>{t('profile.tapToEdit')}</Text>}
      </FadeScrollView>

      <PhotoSheet
        visible={photoOpen}
        hasPhoto={profile.photoUri !== ''}
        onClose={() => setPhotoOpen(false)}
        onChoose={choose}
        onRemove={remove}
      />
    </SafeAreaView>
  );
}
