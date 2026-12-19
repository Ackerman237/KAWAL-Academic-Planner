import React, { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Database, Trash2 } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { Card } from '../../../components/ui/Card.tsx';
import { Button } from '../../../components/ui/Button.tsx';
import { getDataCounts } from '../../../data/repositories/backupRepo.ts';
import { getDatabaseBytes, getCacheBytes, clearCache } from '../../../services/storageService.ts';
import { formatBytes, type StorageInfo } from '../../../domain/storageInfo.ts';
import { createStyles as createScreenStyles } from '../backup.styles.ts';
import { createStorageCardStyles } from './storageCard.styles.ts';

interface StorageCardProps {
  /** Teks "Cadangan terakhir" yang sudah diformat oleh layar. */
  lastBackupText: string;
  showAlert: (opts: {
    title: string;
    message: string;
    variant: 'info' | 'success' | 'warning' | 'danger';
    cancelLabel?: string;
    confirmLabel?: string;
    onConfirm?: () => void;
  }) => void;
}

/** Kartu info penyimpanan dengan bahasa awam, plus tombol bersihkan berkas sementara. */
export const StorageCard: React.FC<StorageCardProps> = ({ lastBackupText, showAlert }) => {
  const { theme: THEME } = useTheme();
  const screenStyles = useThemedStyles(createScreenStyles);
  const styles = useThemedStyles(createStorageCardStyles);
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

  const handleClear = () => {
    if (clearing) return;
    showAlert({
      title: t('backup.storageClearTitle'),
      message: t('backup.storageClearMsg'),
      variant: 'warning',
      cancelLabel: t('actions.cancel'),
      confirmLabel: t('backup.storageClearConfirm'),
      onConfirm: () => {
        void (async () => {
          setClearing(true);
          try {
            const freed = await clearCache();
            await load();
            showAlert({
              title: t('backup.storageClearedTitle'),
              message: t('backup.storageClearedMsg', { size: formatBytes(freed) }),
              variant: 'success',
            });
          } catch {
            showAlert({
              title: t('backup.storageClearFailedTitle'),
              message: t('backup.storageClearFailedMsg'),
              variant: 'danger',
            });
          } finally {
            setClearing(false);
          }
        })();
      },
    });
  };

  const dash = '—';
  const counts = info?.counts;

  return (
    <Card backgroundColor={THEME.colors.surfacePure} style={screenStyles.sectionCard}>
      <View style={screenStyles.cardHeaderRow}>
        <View style={screenStyles.cardIconBoxYellow}>
          <Database size={22} color={THEME.colors.onPrimary} strokeWidth={2.5} />
        </View>
        <View style={screenStyles.cardHeaderTextGroup}>
          <Text style={screenStyles.cardTitle}>{t('backup.storageTitle')}</Text>
          <Text style={screenStyles.cardSubtitle}>{t('backup.storageSub')}</Text>
        </View>
      </View>

      <View style={styles.rowsBox}>
        <View style={styles.row}>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>{t('backup.storageData')}</Text>
            <Text style={styles.rowHint}>{t('backup.storageDataHint')}</Text>
          </View>
          <Text style={styles.rowValue}>{info ? formatBytes(info.databaseBytes) : dash}</Text>
        </View>

        <View style={[styles.row, styles.rowDivider]}>
          <Text style={styles.countsText}>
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
        </View>

        <View style={[styles.row, styles.rowDivider]}>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>{t('backup.storageCache')}</Text>
            <Text style={styles.rowHint}>{t('backup.storageCacheHint')}</Text>
          </View>
          <Text style={styles.rowValue}>{info ? formatBytes(info.cacheBytes) : dash}</Text>
        </View>

        <View style={[styles.row, styles.rowDivider]}>
          <View style={styles.rowTextGroup}>
            <Text style={styles.rowLabel}>{t('backup.storageLast')}</Text>
          </View>
          <Text style={styles.rowValue}>{lastBackupText}</Text>
        </View>
      </View>

      <Button
        title={t('backup.storageClear')}
        variant="secondary"
        onPress={handleClear}
        disabled={clearing || !info || info.cacheBytes === 0}
        leftIcon={<Trash2 size={18} color={THEME.colors.ink} strokeWidth={2.5} />}
      />
    </Card>
  );
};
