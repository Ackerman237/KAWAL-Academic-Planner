import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, File } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import {
  exportBackupToKbk,
  restoreBackupFromKbk,
  getLastBackupMetadata,
  recordLastBackup,
} from '../../data/repositories/backupRepo.ts';
import {
  getDriveAccountInfo,
  restoreDriveSession,
  connectGoogleDrive,
  disconnectGoogleDrive,
  uploadBackupToDrive,
  listDriveBackups,
  getDriveBackupContent,
} from '../../services/driveService.ts';
import { adoptAccountPhoto } from '../../features/profile/photo.ts';
import { shareBackupFile, pickBackupFile } from '../../services/backupFileService.ts';
import { peekKbkHeader } from '../../domain/backupCrypto.ts';
import { MAX_BACKUP_BYTES } from '../../domain/backup.ts';
import { formatDateIndoMedium, localTodayStr } from '../../domain/time.ts';
import { BackupCard } from './components/BackupCard.tsx';
import { DriveCard } from './components/DriveCard.tsx';
import { ContentsCard } from './components/ContentsCard.tsx';
import { StorageCard } from './components/StorageCard.tsx';
import { PasswordSheet } from './components/PasswordSheet.tsx';
import { useBackupDialog } from './components/useBackupDialog.tsx';
import { ScreenTips } from '../../features/tutorial/ScreenTips.tsx';
import { createStyles } from './backup.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

/** Layar Cadangan & Penyimpanan (26:12062, 26:12154, 26:12236) dan dialognya (26:12329). */
export default function BackupScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, backup } = useTheme().theme.kawal;
  const router = useRouter();
  const { t } = useTranslation();
  const { show, dialog } = useBackupDialog();

  const [driveAccount, setDriveAccount] = useState(() => getDriveAccountInfo());
  const [syncing, setSyncing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastMeta, setLastMeta] = useState(() => getLastBackupMetadata());
  const [driveMeta, setDriveMeta] = useState(() => getLastBackupMetadata(true));
  // Berkas lama yang dikunci kata sandi, menunggu kata sandinya.
  const [locked, setLocked] = useState<Uint8Array | null>(null);
  const [passwordError, setPasswordError] = useState<string | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    void restoreDriveSession().then((acc) => {
      if (alive) setDriveAccount(acc);
    });
    return () => {
      alive = false;
    };
  }, []);

  const dateOf = (timestamp: number) => (timestamp === 0 ? null : formatDateIndoMedium(localTodayStr(timestamp)));
  const lastDate = dateOf(lastMeta.timestamp);
  const driveDate = dateOf(driveMeta.timestamp);

  const showFailure = (title: string, message: string) =>
    show({ icon: 'alert', failed: true, title, message, confirmLabel: t('backup.close') });

  const showSuccess = (title: string, message: string) =>
    show({ icon: 'done', title, message, confirmLabel: t('backup.finish') });

  const markBackedUp = (sizeBytes: number, toDrive = false) => {
    recordLastBackup(sizeBytes, toDrive);
    setLastMeta(getLastBackupMetadata());
    setDriveMeta(getLastBackupMetadata(true));
  };

  const connect = async () => {
    try {
      const res = await connectGoogleDrive();
      void adoptAccountPhoto(res.photo);
      setDriveAccount(res);
      if (res.isConnected) {
        showSuccess(t('backup.connectedTitle'), t('backup.connectedMsg', { email: res.email }));
      }
    } catch (err: any) {
      showFailure(t('backup.connectFailedTitle'), err?.message || t('driveMsg.connectFailed'));
    }
  };

  const disconnect = async () => {
    await disconnectGoogleDrive();
    setDriveAccount(getDriveAccountInfo());
  };

  const handleAccount = () => {
    if (driveAccount.isConnected) {
      show({
        icon: 'link',
        danger: true,
        title: t('backup.disconnectTitle'),
        message: t('backup.disconnectMsg', { email: driveAccount.email }),
        cancelLabel: t('actions.cancel'),
        confirmLabel: t('backup.disconnect'),
        onConfirm: () => void disconnect(),
      });
    } else {
      show({
        icon: 'cloud',
        title: t('backup.connectTitle'),
        message: t('backup.connectMsg'),
        cancelLabel: t('actions.cancel'),
        confirmLabel: t('backup.connectAccount'),
        onConfirm: () => void connect(),
      });
    }
  };

  const uploadToDrive = async () => {
    setSyncing(true);
    try {
      const exported = await exportBackupToKbk();
      if (!exported.ok) throw new Error(exported.message);
      const { summary } = exported;
      const driveRes = await uploadBackupToDrive(exported.bytes);
      markBackedUp(exported.bytes.length, true);
      showSuccess(
        t('backup.uploadedTitle'),
        t('backup.uploadedMsg', {
          courses: summary.courseCount,
          tasks: summary.taskCount,
          events: summary.eventCount,
          size: (summary.sizeBytes / 1024).toFixed(1),
          total: driveRes.totalBackups,
        })
      );
    } catch (err: any) {
      showFailure(t('backup.uploadFailedTitle'), err?.message || t('backup.uploadFailedMsg'));
    } finally {
      setSyncing(false);
    }
  };

  const saveToFile = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await exportBackupToKbk();
      if (!res.ok) {
        showFailure(t('backup.localSaveFailed'), res.message);
        return;
      }
      if (!(await shareBackupFile(res.bytes))) {
        showFailure(t('backup.localSaveFailed'), t('backup.shareUnavailable'));
        return;
      }
      markBackedUp(res.bytes.length);
      showSuccess(
        t('backup.localSavedTitle'),
        t('backup.localSavedMsg', {
          courses: res.summary.courseCount,
          tasks: res.summary.taskCount,
          events: res.summary.eventCount,
          size: (res.bytes.length / 1024).toFixed(1),
        })
      );
    } catch (err: any) {
      showFailure(t('backup.localSaveFailed'), err?.message || t('backup.uploadFailedMsg'));
    } finally {
      setBusy(false);
    }
  };

  const restoreFromBytes = async (bytes: Uint8Array, password?: string) => {
    setBusy(true);
    try {
      const result = await restoreBackupFromKbk(bytes, password);
      if (!result.success && password !== undefined) {
        setPasswordError(result.message);
        return;
      }
      setLocked(null);
      if (result.success) showSuccess(t('backup.restoreOkTitle'), result.message);
      else showFailure(t('backup.restoreFailTitle'), result.message);
    } catch (err: any) {
      setLocked(null);
      showFailure(t('backup.restoreFailTitle'), err?.message || t('backup.pickFailed'));
    } finally {
      setBusy(false);
    }
  };

  const openBackup = async (bytes: Uint8Array) => {
    if (peekKbkHeader(bytes)?.encrypted) {
      setPasswordError(undefined);
      setLocked(bytes);
    } else {
      await restoreFromBytes(bytes);
    }
  };

  const restoreFromDrive = async () => {
    setBusy(true);
    try {
      const latest = (await listDriveBackups())[0];
      if (!latest) {
        show({
          icon: 'cloud',
          title: t('backup.noBackupTitle'),
          message: t('backup.noBackupMsg'),
          confirmLabel: t('backup.close'),
        });
        return;
      }
      const content = await getDriveBackupContent(latest.id);
      if (!content) {
        showFailure(t('backup.restoreFailedTitle'), t('backup.unreadableMsg'));
        return;
      }
      await openBackup(content);
    } catch (err: any) {
      showFailure(t('backup.restoreFailTitle'), err?.message || t('backup.restoreFetchFailed'));
    } finally {
      setBusy(false);
    }
  };

  const restoreFromFile = async () => {
    setBusy(true);
    try {
      const picked = await pickBackupFile();
      if (picked.status === 'cancelled') return;
      if (picked.status === 'tooBig') {
        showFailure(
          t('backup.restoreFailTitle'),
          t('validation.backupTooBig', { size: (picked.sizeBytes / (1024 * 1024)).toFixed(1) })
        );
        return;
      }
      if (picked.bytes.length <= MAX_BACKUP_BYTES) await openBackup(picked.bytes);
    } catch (err: any) {
      showFailure(t('backup.restoreFailTitle'), err?.message || t('backup.pickFailed'));
    } finally {
      setBusy(false);
    }
  };

  /** Dua konfirmasi berurutan sebelum data di HP ditimpa. */
  const askRestore = (title: string, message: string, run: () => void) => {
    show({
      icon: 'restore',
      title,
      message,
      cancelLabel: t('actions.cancel'),
      confirmLabel: t('backup.proceed'),
      onConfirm: () =>
        show({
          icon: 'alert',
          danger: true,
          title: t('backup.overwriteTitle'),
          message: t('backup.overwriteMsg'),
          cancelLabel: t('actions.cancel'),
          confirmLabel: t('backup.overwriteYes'),
          onConfirm: run,
        }),
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.back}
            accessibilityRole="button"
            accessibilityLabel={t('settings.back')}
          >
            <ArrowLeft size={backup.tileIcon} color={colors.text} />
          </Pressable>
          <View style={styles.headerTexts}>
            <Text style={styles.title} accessibilityRole="header">{t('settings.backup')}</Text>
            <Text style={styles.subtitle}>{t('backup.subtitle')}</Text>
          </View>
        </View>

        <ContentsCard />

        <DriveCard
          account={driveAccount}
          lastBackup={driveDate && `${driveDate}, ${driveMeta.formattedSize}`}
          syncing={syncing}
          busy={busy}
          onAccount={handleAccount}
          onBackup={() => void uploadToDrive()}
          onRestore={() =>
            askRestore(t('backup.restoreTitle'), t('backup.restoreMsg'), () => void restoreFromDrive())
          }
        />

        <BackupCard
          icon={<File size={backup.tileIcon} color={colors.primary} />}
          title={t('backup.localTitle')}
          subtitle={t('backup.localSub')}
        >
          <View style={styles.fileBody}>
            <AppButton
              title={t('backup.localSave')}
              icon={<File size={backup.buttonIcon} color={colors.onPrimary} />}
              style={styles.button}
              labelStyle={styles.buttonText}
              disabled={busy}
              onPress={() => void saveToFile()}
            />
            <AppButton
              title={t('backup.localRestore')}
              variant="secondary"
              style={styles.button}
              labelStyle={styles.buttonText}
              disabled={busy}
              onPress={() =>
                askRestore(t('backup.restoreFileTitle'), t('backup.restoreFileMsg'), () => void restoreFromFile())
              }
            />
            <Text style={styles.fileHint}>{t('backup.localHint')}</Text>
          </View>
        </BackupCard>

        <StorageCard lastBackupText={lastDate ?? t('backup.storageLastNone')} showDialog={show} />

        <Text style={styles.note}>{t('backup.sizeNote')}</Text>
      </FadeScrollView>

      <PasswordSheet
        visible={locked !== null}
        errorMessage={passwordError}
        busy={busy}
        onSubmit={(password) => {
          setPasswordError(undefined);
          if (locked) void restoreFromBytes(locked, password);
        }}
        onClose={() => setLocked(null)}
      />
      <ScreenTips screen="backup" paused={locked !== null || busy} />
      {dialog}
    </SafeAreaView>
  );
}
