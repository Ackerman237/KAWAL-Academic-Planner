import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppNote } from '../../../components/ui/kawal/AppNote.tsx';
import { AppOptionRow } from '../../../components/ui/kawal/AppOptionRow.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { getLanguagePreference } from '../../../data/repositories/languageRepo.ts';
import { changeAppLanguage } from '../../../i18n/index.ts';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../../../domain/language.ts';
import { createStyles } from './language.styles.ts';

export default function LanguageScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();
  const [lang, setLang] = useState<SupportedLanguage>(() => getLanguagePreference());

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('settings.language')} onBack={() => router.back()} backLabel={t('settings.back')} />
        <Text style={styles.label}>{t('settings.languageSub')}</Text>
        <View style={styles.options} accessibilityRole="radiogroup">
          {SUPPORTED_LANGUAGES.map((opt) => (
            <AppOptionRow
              key={opt.code}
              title={t(`language.options.${opt.code}.title`)}
              subtitle={t(`language.options.${opt.code}.subtitle`)}
              selected={lang === opt.code}
              onPress={() => {
                changeAppLanguage(opt.code);
                setLang(opt.code);
              }}
            />
          ))}
        </View>
        <AppNote text={t('language.instant')} />
      </ScrollView>
    </SafeAreaView>
  );
}
