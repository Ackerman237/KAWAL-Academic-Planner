import React, { useEffect } from 'react';
import { UpdateModal } from '../../components/ui/UpdateModal.tsx';
import { cleanupDownloadedApk, isUpdateIgnored } from '../../services/appUpdateService.ts';
import { useAppUpdate } from './useAppUpdate.ts';
import { getAvailableUpdate } from './updateStore.ts';

export const UpdatePrompt: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const { check, reopen, modalProps } = useAppUpdate();

  useEffect(() => {
    if (!enabled) return;
    void cleanupDownloadedApk();
    const known = getAvailableUpdate();
    if (known && !isUpdateIgnored(known.tag)) reopen();
    void check(false);
  }, [enabled, check, reopen]);

  return <UpdateModal {...modalProps} />;
};
