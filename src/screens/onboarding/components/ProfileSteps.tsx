import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Camera, Hash, PencilLine, School, User } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppAvatar } from '../../../components/ui/kawal/AppAvatar.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppField } from '../../../components/ui/kawal/AppField.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { FIELD_MAX_LENGTH, type Profile } from '../../../domain/profile.ts';
import { dayPart } from '../../../domain/homeSummary.ts';
import { createStyles } from '../onboarding.styles.ts';

interface FieldsProps {
  profile: Profile;
  onChange: (patch: Partial<Profile>) => void;
}

/** Langkah 3: nama panggilan dan pratinjau sapaan (22:6430). */
export function NameStep({ profile, onChange }: FieldsProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, onboarding } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const name = profile.nickname.trim();
  return (
    <View>
      <AppField
        label={`${t('profile.fields.nickname')}*`}
        value={profile.nickname}
        onChangeText={(nickname) => onChange({ nickname })}
        placeholder={t('onboarding.nicknameExample')}
        maxLength={FIELD_MAX_LENGTH.nickname}
        autoCapitalize="words"
        icon={<User size={onboarding.fieldIcon} color={colors.textMuted} />}
      />
      <View style={styles.preview}>
        <Text style={styles.previewLabel}>{t('profile.previewLabel')}</Text>
        <Text style={styles.previewText}>
          {t('profile.preview', { time: t(`home.greeting.${dayPart(new Date().getHours())}`), name: name || '…' })}
        </Text>
      </View>
      <Text style={[styles.note, styles.noteClose]}>{t('onboarding.nameNote')}</Text>
    </View>
  );
}

const SCHOOL_FIELDS = [
  { field: 'campus', icon: School },
  { field: 'major', icon: PencilLine },
  { field: 'studentId', icon: Hash },
] as const;

/** Langkah 4: sekolah (31:1191) atau kampus (22:6458). */
export function SchoolStep({ profile, onChange }: FieldsProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, onboarding } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const context = profile.stage === 'college' ? undefined : 'school';
  return (
    <View style={styles.fields}>
      {SCHOOL_FIELDS.map(({ field, icon: Icon }) => (
        <AppField
          key={field}
          label={t(`onboarding.labels.${field}`, { context })}
          value={profile[field]}
          onChangeText={(value) => onChange({ [field]: value })}
          placeholder={t(`onboarding.examples.${field}`, { context })}
          maxLength={FIELD_MAX_LENGTH[field]}
          keyboardType={field === 'studentId' ? 'number-pad' : 'default'}
          autoCapitalize="words"
          icon={<Icon size={onboarding.fieldIcon} color={colors.textMuted} />}
        />
      ))}
    </View>
  );
}

interface PhotoStepProps {
  profile: Profile;
  onBadge: () => void;
  onGallery: () => void;
  onInitial: () => void;
}

/** Langkah 6: foto profil (22:6528). */
export function PhotoStep({ profile, onBadge, onGallery, onInitial }: PhotoStepProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, onboarding } = useTheme().theme.kawal;
  const { t } = useTranslation();
  return (
    <View>
      <View style={styles.avatarWrap}>
        <View style={styles.avatar}>
          <AppAvatar profile={profile} size={onboarding.avatar.size} color={colors.onPrimary} />
        </View>
        <Pressable
          onPress={onBadge}
          style={styles.cameraBadge}
          accessibilityRole="button"
          accessibilityLabel={t('profile.changePhoto')}
        >
          <Camera size={onboarding.icon} color={styles.cameraColor.color} strokeWidth={2} />
        </Pressable>
      </View>
      <AppButton title={t('onboarding.pickGallery')} variant="secondary" onPress={onGallery} style={styles.gallery} />
      <Pressable onPress={onInitial} style={styles.link} accessibilityRole="button">
        <Text style={styles.linkText}>{t('profile.useInitial')}</Text>
      </Pressable>
    </View>
  );
}
