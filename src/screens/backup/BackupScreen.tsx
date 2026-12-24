import React, { useEffect, useRef, useState } from 'react';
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
  getAutoBackupAccount,
  setAutoBackupAccount,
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
import { runAutoBackup } from '../../features/backup/autoBackup.ts';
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
import { LoadingDialog } from '../../components/ui/kawal/LoadingDialog.tsx';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

/** Layar Cadangan & Penyimpanan (26:12062, 26:12154, 26:12236) dan dialognya (26:12329). */
export default function BackupScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, backup, loader } = useTheme().theme.kawal;
  const router = useRouter();
  const { t } = useTranslation();
  const { show, dialog } = useBackupDialog();

  const [driveAccount, setDriveAccount] = useState(() => getDriveAccountInfo());
  const [syncing, setSyncing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastMeta, setLastMeta] = useState(() => getLastBackupMetadata());
  const [driveMeta, setDriveMeta] = useState(() => getLastBackupMetadata(true));
  const [autoAccount, setAutoAccount] = useState(() => getAutoBackupAccount());
  const [restoring, setRestoring] = useState(false);
  const restoringSince = useRef(0);
  // Hanya selama masih mengunduh; sesudah data mulai ditimpa tidak bisa dibatalkan.
  const [cancellable, setCancellable] = useState(false);
  const downloadRun = useRef(0);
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

  const refreshMeta = () => {
    setLastMeta(getLastBackupMetadata());
    setDriveMeta(getLastBackupMetadata(true));
  };

  const markBackedUp = (sizeBytes: number, toDrive = false) => {
    recordLastBackup(sizeBytes, toDrive);
    refreshMeta();
  };

  const setAuto = (email: string | undefined) => {
    setAutoBackupAccount(email);
    setAutoAccount(email);
    if (email) void runAutoBackup().then((done) => done && refreshMeta());
  };

  const askAuto = (email: string) =>
    show({
      icon: 'cloud',
      title: t('backup.autoAskTitle'),
      message: t('backup.autoAskMsg'),
      cancelLabel: t('backup.autoLater'),
      confirmLabel: t('backup.autoEnable'),
      onConfirm: () => setAuto(email),
    });

  /** Sesudah akun tersambung: tawarkan pulihkan bila Drive sudah berisi, baru tanya soal otomatis. */
  const afterConnect = async (email: string) => {
    const connected = () =>
      show({
        icon: 'done',
        title: t('backup.connectedTitle'),
        message: t('backup.connectedMsg', { email }),
        confirmLabel: t('backup.finish'),
      });
    let latest;
    setBusy(true);
    try {
      latest = (await listDriveBackups())[0];
    } catch {
      connected();
      return;
    } finally {
      setBusy(false);
    }
    if (getAutoBackupAccount() === email) return connected();
    if (!latest) return askAuto(email);
    show({
      icon: 'restore',
      title: t('backup.foundTitle'),
      message: t('backup.foundMsg', {
        date: formatDateIndoMedium(localTodayStr(Date.parse(latest.createdTime))),
      }),
      cancelLabel: t('backup.autoLater'),
      confirmLabel: t('backup.foundRestore'),
      onCancel: () => askAuto(email),
      onConfirm: () =>
        show({
          icon: 'alert',
          danger: true,
          title: t('backup.overwriteTitle'),
          message: t('backup.overwriteMsg'),
          cancelLabel: t('actions.cancel'),
          confirmLabel: t('backup.overwriteYes'),
          onCancel: () => askAuto(email),
          onConfirm: () => void restoreFromDrive(() => askAuto(email)),
        }),
    });
  };

  const startRestoring = () => {
    restoringSince.current = Date.now();
    setRestoring(true);
  };

  /** Ditahan minimal satu siklus supaya animasinya tidak sekadar berkedip. */
  const stopRestoring = async () => {
    const left = restoringSince.current + loader.duration - Date.now();
    if (left > 0) await new Promise((resolve) => setTimeout(resolve, left));
    setRestoring(false);
  };

  const cancelRestore = () => {
    downloadRun.current += 1;
    setCancellable(false);
    setRestoring(false);
    setBusy(false);
  };

  const connect = async () => {
    try {
      const res = await connectGoogleDrive();
      void adoptAccountPhoto(res.photo);
      setDriveAccount(res);
      if (res.isConnected && res.email) await afterConnect(res.email);
    } catch (err: any) {
      showFailure(t('backup.connectFailedTitle'), err?.message || t('driveMsg.connectFailed'));
    }
  };

  const disconnect = async () => {
    await disconnectGoogleDrive();
    setAuto(undefined);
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

  const restoreFromBytes = async (bytes: Uint8Array, password?: string, then?: () => void) => {
    setBusy(true);
    if (password !== undefined) startRestoring();
    try {
      const result = await restoreBackupFromKbk(bytes, password);
      await stopRestoring();
      if (!result.success && password !== undefined) {
        setPasswordError(result.message);
        return;
      }
      setLocked(null);
      if (result.success) {
        show({
          icon: 'done',
          title: t('backup.restoreOkTitle'),
          message: result.message,
          confirmLabel: t('backup.finish'),
          onConfirm: then,
        });
      }
      else showFailure(t('backup.restoreFailTitle'), result.message);
    } catch (err: any) {
      setRestoring(false);
      setLocked(null);
      showFailure(t('backup.restoreFailTitle'), err?.message || t('backup.pickFailed'));
    } finally {
      setBusy(false);
    }
  };

  const openBackup = async (bytes: Uint8Array, then?: () => void) => {
    if (peekKbkHeader(bytes)?.encrypted) {
      setRestoring(false);
      setPasswordError(undefined);
      setLocked(bytes);
    } else {
      await restoreFromBytes(bytes, undefined, then);
    }
  };

  const restoreFromDrive = async (then?: () => void) => {
    setBusy(true);
    startRestoring();
    setCancellable(true);
    const run = ++downloadRun.current;
    try {
      const latest = (await listDriveBackups())[0];
      if (run !== downloadRun.current) return;
      if (!latest) {
        setRestoring(false);
        show({
          icon: 'cloud',
          title: t('backup.noBackupTitle'),
          message: t('backup.noBackupMsg'),
          confirmLabel: t('backup.close'),
        });
        return;
      }
      const content = await getDriveBackupContent(latest.id);
      if (run !== downloadRun.current) return;
      setCancellable(false);
      if (!content) {
        setRestoring(false);
        showFailure(t('backup.restoreFailedTitle'), t('backup.unreadableMsg'));
        return;
      }
      await openBackup(content, then);
    } catch (err: any) {
      if (run !== downloadRun.current) return;
      setRestoring(false);
      showFailure(t('backup.restoreFailTitle'), err?.message || t('backup.restoreFetchFailed'));
    } finally {
      if (run === downloadRun.current) {
        setCancellable(false);
        setBusy(false);
      }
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
      if (picked.bytes.length <= MAX_BACKUP_BYTES) {
        startRestoring();
        await openBackup(picked.bytes);
      }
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
          autoOn={autoAccount !== undefined && autoAccount === driveAccount.email}
          onToggleAuto={(on) => setAuto(on ? driveAccount.email : undefined)}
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
      <LoadingDialog visible={restoring} label={t('backup.restoring')}
        cancelLabel={t('actions.cancel')}
        onCancel={cancellable ? cancelRestore : undefined}
      />
      <ScreenTips screen="backup" paused={locked !== null || busy} />
      {dialog}
    </SafeAreaView>
  );
}
