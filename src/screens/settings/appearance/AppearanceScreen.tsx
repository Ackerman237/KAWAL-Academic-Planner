import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sun, Moon, Smartphone } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { schemeFor } from '../../../theme/scheme.ts';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { OptionCard } from '../../../components/ui/OptionCard.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { canRestartApp, exitApp } from '../../../services/appControl.ts';
import { getThemePreference, setThemePreference } from '../../../data/repositories/themeRepo.ts';
import { getThemePreferenceOptions } from '../../../domain/settingsLabels.ts';
import type { ThemePreference } from '../../../domain/theme.ts';

const ICONS: Record<ThemePreference, React.ReactNode> = {
  LIGHT: <Sun size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
  DARK: <Moon size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
  SYSTEM: <Smartphone size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
};

export default function AppearanceScreen() {
  const [pref, setPref] = useState<ThemePreference>(() => getThemePreference());
  const { showAlert, alertElement } = useKawalAlert();
  const { t } = useTranslation();

  const handleSelect = (next: ThemePreference) => {
    if (next === pref) return;
    setThemePreference(next);
    setPref(next);

    // Warna dibaca saat app dibuka, jadi beri tahu bila skema berubah.
    if ((schemeFor(next) === 'dark') !== THEME.isDark) {
      if (canRestartApp()) {
        showAlert({
          title: t('theme.closeTitle'),
          message: t('theme.closeMessage'),
          variant: 'info',
          confirmLabel: t('theme.closeConfirm'),
          onClose: exitApp,
        });
      } else {
        // Build lama tanpa modul native: menutup layar saja tidak membuang JS lama.
        showAlert({
          title: t('theme.reopenTitle'),
          message: t('theme.reopenMessage'),
          variant: 'info',
        });
      }
    }
  };

  return (
    <SettingsPage
      title={t('settings.appearance')}
      subtitle={t('settings.appearanceSub')}
      overlay={alertElement}
    >
      {getThemePreferenceOptions().map((opt) => (
        <OptionCard
          key={opt.key}
          title={opt.title}
          subtitle={opt.subtitle}
          icon={ICONS[opt.key]}
          selected={pref === opt.key}
          onPress={() => handleSelect(opt.key)}
        />
      ))}
    </SettingsPage>
  );
}
