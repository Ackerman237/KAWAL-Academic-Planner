import React from 'react';
import { useTranslation } from 'react-i18next';
import { setAutoBackupAccount } from '../../../data/repositories/backupRepo.ts';
import { getSemestersFromDb } from '../../../data/repositories/semestersRepo.ts';
import { connectGoogleDrive } from '../../../services/driveService.ts';
import { runAutoBackup } from '../../../features/backup/autoBackup.ts';
import { adoptAccountPhoto } from '../../../features/profile/photo.ts';
import { showToast } from '../../../features/feedback/toast.ts';
import { useBackupDialog } from '../../backup/components/useBackupDialog.tsx';
import { useRestore } from '../../backup/components/useRestore.tsx';

interface Options {
  /** Data lama sudah masuk, onboarding selesai. */
  onDone: () => void;
  /** Cadangannya tidak berisi semester, jadi onboarding tetap diteruskan. */
  onNoSemester: () => void;
}

/** Aksi layar "Selamat datang kembali": pulihkan dari akun Google atau berkas. */
export function useReturningUser({ onDone, onNoSemester }: Options) {
  const { t } = useTranslation();
  const { show, dialog } = useBackupDialog();

  const finish = () => {
    showToast(t('backup.restoreOkTitle'), 'done');
    onDone();
  };

  const { busy, restoreFromDrive, restoreFromFile, restoreViews } = useRestore({
    show,
    onRestored: (_message, then) => {
      if (getSemestersFromDb().length === 0) {
        onNoSemester();
        show({
          icon: 'alert',
          title: t('backup.restoreOkTitle'),
          message: t('onboarding.returningNoSemester'),
          confirmLabel: t('backup.close'),
        });
        return;
      }
      if (then) then();
      else finish();
    },
  });

  const askAuto = (email: string) =>
    show({
      icon: 'cloud',
      title: t('backup.autoAskTitle'),
      message: t('backup.autoAskMsg'),
      cancelLabel: t('backup.autoLater'),
      confirmLabel: t('backup.autoEnable'),
      onConfirm: () => {
        setAutoBackupAccount(email);
        void runAutoBackup();
        finish();
      },
      onCancel: finish,
      onDismiss: finish,
    });

  const fromDrive = async () => {
    try {
      const account = await connectGoogleDrive();
      const { email } = account;
      if (!account.isConnected || !email) return;
      await adoptAccountPhoto(account.photo);
      await restoreFromDrive(() => askAuto(email));
    } catch (err: any) {
      show({
        icon: 'alert',
        failed: true,
        title: t('backup.connectFailedTitle'),
        message: err?.message || t('driveMsg.connectFailed'),
        confirmLabel: t('backup.close'),
      });
    }
  };

  /** Onboarding yang diulang bisa saja sudah berisi data, jadi tanya dulu sebelum menimpa. */
  const confirmed = (run: () => void) => () => {
    if (getSemestersFromDb().length === 0) return run();
    show({
      icon: 'alert',
      danger: true,
      title: t('backup.overwriteTitle'),
      message: t('backup.overwriteMsg'),
      cancelLabel: t('actions.cancel'),
      confirmLabel: t('backup.overwriteYes'),
      onConfirm: run,
    });
  };

  const views = (
    <>
      {restoreViews}
      {dialog}
    </>
  );

  return {
    busy,
    fromDrive: confirmed(() => void fromDrive()),
    fromFile: confirmed(() => void restoreFromFile()),
    views,
  };
}
