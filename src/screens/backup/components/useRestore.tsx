import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingDialog } from '../../../components/ui/kawal/LoadingDialog.tsx';
import { restoreBackupFromKbk } from '../../../data/repositories/backupRepo.ts';
import { listDriveBackups, getDriveBackupContent } from '../../../services/driveService.ts';
import { pickBackupFile } from '../../../services/backupFileService.ts';
import { peekKbkHeader } from '../../../domain/backupCrypto.ts';
import { MAX_BACKUP_BYTES } from '../../../domain/backup.ts';
import { useTheme } from '../../../theme/ThemeProvider.tsx';
import { PasswordSheet } from './PasswordSheet.tsx';
import type { ShowBackupDialog } from './useBackupDialog.tsx';

interface Options {
  show: ShowBackupDialog;
  /** Data sudah dipulihkan. `then` diteruskan dari pemanggil `restoreFromDrive`. */
  onRestored: (message: string, then?: () => void) => void;
}

/**
 * Memulihkan cadangan dari Drive atau berkas, lengkap dengan animasi, tombol batal, dan kata sandi.
 * Dipakai layar Cadangan dan layar pertama onboarding. Pasang `restoreViews` di layar.
 */
export function useRestore({ show, onRestored }: Options) {
  const { loader } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const restoringSince = useRef(0);
  // Hanya selama masih mengunduh; sesudah data mulai ditimpa tidak bisa dibatalkan.
  const [cancellable, setCancellable] = useState(false);
  const downloadRun = useRef(0);
  // Berkas lama yang dikunci kata sandi, menunggu kata sandinya.
  const [locked, setLocked] = useState<Uint8Array | null>(null);
  const [passwordError, setPasswordError] = useState<string | undefined>(undefined);

  const showFailure = (title: string, message: string) =>
    show({ icon: 'alert', failed: true, title, message, confirmLabel: t('backup.close') });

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
      if (result.success) onRestored(result.message, then);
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
      setRestoring(false);
      showFailure(t('backup.restoreFailTitle'), err?.message || t('backup.pickFailed'));
    } finally {
      setBusy(false);
    }
  };

  const restoreViews = (
    <>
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
      <LoadingDialog
        visible={restoring}
        label={t('backup.restoring')}
        cancelLabel={t('actions.cancel')}
        onCancel={cancellable ? cancelRestore : undefined}
      />
    </>
  );

  return { busy, setBusy, locked, restoreFromDrive, restoreFromFile, restoreViews };
}
