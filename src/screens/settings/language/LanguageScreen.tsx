import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppNote } from '../../../components/ui/kawal/AppNote.tsx';
import { AppOptionPage } from '../../../components/ui/kawal/AppOptionPage.tsx';
import { getLanguagePreference } from '../../../data/repositories/languageRepo.ts';
import { changeAppLanguage } from '../../../i18n/index.ts';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../../../domain/language.ts';

export default function LanguageScreen() {
  const { t } = useTranslation();
  const [lang, setLang] = useState<SupportedLanguage>(() => getLanguagePreference());

  return (
    <AppOptionPage
      title={t('settings.language')}
      intro={t('settings.languageSub')}
      options={SUPPORTED_LANGUAGES.map(({ code }) => ({
        key: code,
        title: t(`language.options.${code}.title`),
        subtitle: t(`language.options.${code}.subtitle`),
      }))}
      selected={lang}
      onSelect={(code) => {
        changeAppLanguage(code);
        setLang(code);
      }}
    >
      <AppNote text={t('language.instant')} />
    </AppOptionPage>
  );
}
