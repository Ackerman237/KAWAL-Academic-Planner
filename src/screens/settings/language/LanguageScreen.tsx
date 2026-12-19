import React, { useState } from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { OptionCard } from '../../../components/ui/OptionCard.tsx';
import { getLanguagePreference } from '../../../data/repositories/languageRepo.ts';
import { changeAppLanguage } from '../../../i18n/index.ts';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../../../domain/language.ts';
import { createStyles } from './language.styles.ts';

export default function LanguageScreen() {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [lang, setLang] = useState<SupportedLanguage>(() => getLanguagePreference());

  return (
    <SettingsPage title={t('settings.language')} subtitle={t('settings.languageSub')}>
      {SUPPORTED_LANGUAGES.map((opt) => (
        <OptionCard
          key={opt.code}
          title={opt.nativeName}
          subtitle={opt.name}
          icon={<Text style={styles.codeText}>{opt.code.toUpperCase()}</Text>}
          selected={lang === opt.code}
          onPress={() => {
            changeAppLanguage(opt.code);
            setLang(opt.code);
          }}
        />
      ))}
    </SettingsPage>
  );
}
