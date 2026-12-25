import React, { useEffect } from 'react';
import { cleanupDownloadedApk, isUpdateIgnored } from '../../services/appUpdateService.ts';
import { useHeroDropping } from '../splash/heroDrop.ts';
import { useAppUpdate } from './useAppUpdate.ts';
import { getAvailableUpdate } from './updateStore.ts';
import { UpdateDialog } from './UpdateDialog.tsx';
import { UpdateSheet } from './UpdateSheet.tsx';

/** Jeda sesudah sapaan Beranda mendarat, baru popup muncul. */
const OPEN_DELAY_MS = 400;

export const UpdatePrompt: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const update = useAppUpdate();
  const { check, openPopup } = update;
  // Modal yang dibuka selama sapaan masih beranimasi (Reanimated) terpasang tetapi tidak terlihat.
  const ready = !useHeroDropping() && enabled;

  useEffect(() => {
    if (!ready) return undefined;
    const id = setTimeout(() => {
      void cleanupDownloadedApk();
      const known = getAvailableUpdate();
      const shown = known !== null && !isUpdateIgnored(known.tag);
      if (shown) openPopup();
      // Popup yang sudah tampil (atau sudah ditutup) tidak dibuka lagi oleh hasil pemeriksaan.
      void check(false, { silent: shown });
    }, OPEN_DELAY_MS);
    return () => clearTimeout(id);
  }, [ready, check, openPopup]);

  return (
    <>
      <UpdateDialog update={update} />
      <UpdateSheet update={update} />
    </>
  );
};
