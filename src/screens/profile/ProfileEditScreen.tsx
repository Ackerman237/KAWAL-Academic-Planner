import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { AppKeyboardView } from '../../components/ui/kawal/AppKeyboardView.tsx';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, User } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppChip } from '../../components/ui/kawal/AppChip.tsx';
import { AppField } from '../../components/ui/kawal/AppField.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { showToast } from '../../features/feedback/toast.ts';
import { getProfile, saveProfile } from '../../data/repositories/profileRepo.ts';
import {
  FIELD_MAX_LENGTH,
  PROFILE_FIELDS,
  isValidField,
  type EditableField,
} from '../../domain/profile.ts';
import { gradesFor } from '../../domain/onboarding.ts';
import { saluteKey } from '../../domain/homeGreeting.ts';
import { createStyles } from './profile.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

const isEditable = (field: string): field is EditableField =>
  field !== 'photo' && (PROFILE_FIELDS as readonly string[]).includes(field);

export default function ProfileEditScreen() {
  const { field = '' } = useLocalSearchParams<{ field: string }>();
  return isEditable(field) ? <EditForm key={field} field={field} /> : <Redirect href="/profile" />;
}

/** Satu data per layar (23:7077). */
function EditForm({ field }: { field: EditableField }) {
  const styles = useThemedStyles(createStyles);
  const { colors, profileData } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const router = useRouter();
  const [profile] = useState(getProfile);
  const [text, setText] = useState(() => (field === 'semester' ? '' : profile[field]));
  const [semester, setSemester] = useState(profile.semester);

  const valid = field === 'semester' ? semester !== null : isValidField(field, text);
  const save = () => {
    saveProfile(field === 'semester' ? { semester } : { [field]: text.trim() });
    showToast(t('toast.changes'));
    router.back();
  };

  const context = profile.stage === 'college' ? undefined : 'school';
  const title = t(`profile.fields.${field}`, { context });
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <AppKeyboardView style={styles.avoider}>
      <FadeScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => router.back()}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel={t('actions.back')}
        >
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          <Text style={styles.subtitle}>{t(`profile.hints.${field}`, { context })}</Text>
        </View>

        {field === 'semester' ? (
          <View style={styles.chips}>
            {gradesFor(profile.stage).map((n) => (
              <AppChip key={n} size="md" label={String(n)} selected={semester === n} onPress={() => setSemester(n)} />
            ))}
          </View>
        ) : (
          <AppField
            label={field === 'nickname' ? `${title}*` : title}
            value={text}
            onChangeText={setText}
            maxLength={FIELD_MAX_LENGTH[field]}
            keyboardType={field === 'studentId' ? 'number-pad' : 'default'}
            autoCapitalize="words"
            autoFocus
            icon={field === 'nickname' ? <User size={profileData.icon} color={colors.textMuted} /> : undefined}
          />
        )}

        {field === 'nickname' && text.trim() !== '' && (
          <View style={styles.preview}>
            <Text style={styles.previewLabel}>{t('profile.previewLabel')}</Text>
            <Text style={styles.previewText}>
              {t(`home.saluteName.${saluteKey(new Date().getHours())}`, { name: text.trim() })}
            </Text>
          </View>
        )}

        <View style={styles.spacer} />
        <AppButton title={t('profile.save')} onPress={save} disabled={!valid} />
      </FadeScrollView>
      </AppKeyboardView>
    </SafeAreaView>
  );
}
