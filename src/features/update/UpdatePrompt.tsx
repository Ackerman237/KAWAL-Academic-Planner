import React, { useEffect } from 'react';
import { cleanupDownloadedApk, isUpdateIgnored } from '../../services/appUpdateService.ts';
import { useAppUpdate } from './useAppUpdate.ts';
import { getAvailableUpdate } from './updateStore.ts';
import { UpdateDialog } from './UpdateDialog.tsx';
import { UpdateSheet } from './UpdateSheet.tsx';

export const UpdatePrompt: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const update = useAppUpdate();
  const { check, openPopup } = update;

  useEffect(() => {
    if (!enabled) return;
    void cleanupDownloadedApk();
    const known = getAvailableUpdate();
    if (known && !isUpdateIgnored(known.tag)) openPopup();
    void check(false);
  }, [enabled, check, openPopup]);

  return (
    <>
      <UpdateDialog update={update} />
      <UpdateSheet update={update} />
    </>
  );
};
