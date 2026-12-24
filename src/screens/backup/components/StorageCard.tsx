import React, { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Database, Trash2 } from 'lucide-react-native';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { getDataCounts } from '../../../data/repositories/backupRepo.ts';
import { getDatabaseBytes, getCacheBytes, clearCache } from '../../../services/storageService.ts';
import { formatBytes, type StorageInfo } from '../../../domain/storageInfo.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../backup.styles.ts';
import { BackupCard } from './BackupCard.tsx';
import type { ShowBackupDialog } from './useBackupDialog.tsx';

interface StorageCardProps {
  lastBackupText: string;
  showDialog: ShowBackupDialog;
}

export const StorageCard: React.FC<StorageCardProps> = ({ lastBackupText, showDialog }) => {
  const styles = useThemedStyles(createStyles);
  const { colors, backup } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const [info, setInfo] = useState<StorageInfo | null>(null);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [databaseBytes, cacheBytes] = await Promise.all([getDatabaseBytes(), getCacheBytes()]);
      setInfo({ databaseBytes, cacheBytes, counts: getDataCounts() });
    } catch {
      setInfo(null);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const clear = async () => {
    setClearing(true);
    try {
      const freed = await clearCache();
      await load();
      showDialog({
        icon: 'done',
        title: t('backup.storageClearedTitle'),
        message: t('backup.storageClearedMsg', { size: formatBytes(freed) }),
        confirmLabel: t('backup.finish'),
      });
    } catch {
      showDialog({
        icon: 'alert',
        failed: true,
        title: t('backup.storageClearFailedTitle'),
        message: t('backup.storageClearFailedMsg'),
        confirmLabel: t('backup.close'),
      });
    } finally {
      setClearing(false);
    }
  };

  const askClear = () => {
    if (clearing) return;
    showDialog({
      icon: 'trash',
      title: t('backup.storageClearTitle'),
      message: t('backup.storageClearMsg'),
      cancelLabel: t('actions.cancel'),
      confirmLabel: t('backup.storageClearConfirm'),
      onConfirm: () => void clear(),
    });
  };

  const dash = '—';
  const counts = info?.counts;
  const disabled = clearing || !info || info.cacheBytes === 0;

  const row = (label: string, value: string, hint?: string) => (
    <View style={styles.row}>
      <View style={styles.rowTexts}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint !== undefined && <Text style={styles.rowHint}>{hint}</Text>}
      </View>
      <Text style={styles.rowLabel}>{value}</Text>
    </View>
  );

  return (
    <BackupCard
      icon={<Database size={backup.dbIcon} color={colors.primary} />}
      title={t('backup.storageTitle')}
      subtitle={t('backup.storageSub')}
    >
      <View style={styles.storageBody}>
        <View>
          <View style={styles.rowFirst}>
            {row(t('backup.storageData'), info ? formatBytes(info.databaseBytes) : dash, t('backup.storageDataHint'))}
          </View>
          <View style={styles.rowDivided}>
            {row(t('backup.storageCache'), info ? formatBytes(info.cacheBytes) : dash, t('backup.storageCacheHint'))}
          </View>
          <View style={styles.rowLast}>{row(t('backup.storageLast'), lastBackupText)}</View>
        </View>
        <Text style={styles.counts}>
          {counts
            ? t('backup.storageCounts', {
                semesters: counts.semesters,
                courses: counts.courses,
                events: counts.events,
                tasks: counts.tasks,
                reminders: counts.reminders,
              })
            : dash}
        </Text>
        <AppButton
          title={t('backup.storageClear')}
          variant="secondary"
          size="sm"
          icon={<Trash2 size={backup.buttonIcon} color={colors.text} />}
          style={styles.smallButton}
          disabled={disabled}
          onPress={askClear}
        />
      </View>
    </BackupCard>
  );
};
