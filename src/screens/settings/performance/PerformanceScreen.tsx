import React from 'react';
import { useTranslation } from 'react-i18next';
import { Cpu, BatteryLow, Gauge, Zap } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { OptionCard } from '../../../components/ui/OptionCard.tsx';
import { useDeviceTier } from '../../../features/device/useDeviceTier.ts';
import { getDeviceTierOptions } from '../../../domain/settingsLabels.ts';
import type { DeviceTierPreference } from '../../../domain/deviceTier.ts';

const ICONS: Record<DeviceTierPreference, React.ReactNode> = {
  AUTO: <Cpu size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
  LOW_END: <BatteryLow size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
  STANDARD: <Gauge size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
  HIGH_END: <Zap size={20} color={THEME.colors.ink} strokeWidth={2.5} />,
};

export default function PerformanceScreen() {
  const { preference, setPreference } = useDeviceTier();
  const { t } = useTranslation();

  return (
    <SettingsPage title={t('settings.performance')} subtitle={t('settings.performanceSub')}>
      {getDeviceTierOptions().map((opt) => (
        <OptionCard
          key={opt.key}
          title={opt.title}
          subtitle={opt.subtitle}
          icon={ICONS[opt.key]}
          selected={preference === opt.key}
          onPress={() => setPreference(opt.key)}
        />
      ))}
    </SettingsPage>
  );
}
