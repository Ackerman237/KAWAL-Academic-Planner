import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppOptionPage } from '../../../components/ui/kawal/AppOptionPage.tsx';
import { useDeviceTier } from '../../../features/device/useDeviceTier.ts';
import { getDeviceTierOptions } from '../../../domain/settingsLabels.ts';

export default function PerformanceScreen() {
  const { preference, setPreference } = useDeviceTier();
  const { t } = useTranslation();

  return (
    <AppOptionPage
      title={t('settings.performance')}
      intro={t('settings.performanceSub')}
      options={getDeviceTierOptions()}
      selected={preference}
      onSelect={setPreference}
    />
  );
}
