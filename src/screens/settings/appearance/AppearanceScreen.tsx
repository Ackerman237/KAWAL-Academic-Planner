import React, { useState } from 'react';
import { Sun, Moon, Smartphone } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { OptionCard } from '../../../components/ui/OptionCard.tsx';
import { getThemePreference, setThemePreference } from '../../../data/repositories/themeRepo.ts';
import { THEME_PREFERENCE_OPTIONS } from '../../../domain/settingsLabels.ts';
import type { ThemePreference } from '../../../domain/theme.ts';

const ICONS: Record<ThemePreference, React.ReactNode> = {
  LIGHT: <Sun size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
  DARK: <Moon size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
  SYSTEM: <Smartphone size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
};

export default function AppearanceScreen() {
  const [pref, setPref] = useState<ThemePreference>(() => getThemePreference());

  return (
    <SettingsPage title="Tampilan" subtitle="Terang, gelap, atau ikuti sistem">
      {THEME_PREFERENCE_OPTIONS.map((opt) => (
        <OptionCard
          key={opt.key}
          title={opt.title}
          subtitle={opt.subtitle}
          icon={ICONS[opt.key]}
          selected={pref === opt.key}
          onPress={() => {
            setThemePreference(opt.key);
            setPref(opt.key);
          }}
        />
      ))}
    </SettingsPage>
  );
}
