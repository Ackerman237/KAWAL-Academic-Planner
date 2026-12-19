import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Archive, CalendarClock, Infinity as InfinityIcon } from 'lucide-react-native';
import { useTheme } from '../../../theme/ThemeProvider.tsx';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { OptionCard } from '../../../components/ui/OptionCard.tsx';
import {
  getTaskArchivePreference,
  setTaskArchivePreference,
} from '../../../data/repositories/taskArchiveRepo.ts';
import type { TaskArchivePolicy } from '../../../domain/taskArchive.ts';

const ARCHIVE_OPTIONS: TaskArchivePolicy[] = ['7D', '30D', 'NEVER'];

export default function TaskArchiveScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [policy, setPolicy] = useState<TaskArchivePolicy>(() => getTaskArchivePreference());

  const icons: Record<TaskArchivePolicy, React.ReactNode> = {
    '7D': <Archive size={20} color={theme.colors.ink} strokeWidth={2.5} />,
    '30D': <CalendarClock size={20} color={theme.colors.ink} strokeWidth={2.5} />,
    NEVER: <InfinityIcon size={20} color={theme.colors.ink} strokeWidth={2.5} />,
  };

  const handleSelect = (next: TaskArchivePolicy) => {
    setPolicy(next);
    setTaskArchivePreference(next);
  };

  return (
    <SettingsPage title={t('settings.taskArchive')} subtitle={t('settings.taskArchiveSub')}>
      {ARCHIVE_OPTIONS.map((key) => (
        <OptionCard
          key={key}
          title={t(`taskArchive.options.${key}.title`)}
          subtitle={t(`taskArchive.options.${key}.subtitle`)}
          icon={icons[key]}
          selected={policy === key}
          onPress={() => handleSelect(key)}
        />
      ))}
    </SettingsPage>
  );
}
