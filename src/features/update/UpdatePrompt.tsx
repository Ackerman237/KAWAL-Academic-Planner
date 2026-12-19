import React, { useEffect } from 'react';
import { UpdateModal } from '../../components/ui/UpdateModal.tsx';
import { cleanupDownloadedApk } from '../../services/appUpdateService.ts';
import { useAppUpdate } from './useAppUpdate.ts';

/**
 * Pengecekan pembaruan otomatis saat app dibuka (maksimal sekali sehari).
 * Tanpa internet tidak ada yang tampil dan tidak ada pesan galat.
 */
export const UpdatePrompt: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const { check, modalProps } = useAppUpdate();

  useEffect(() => {
    if (!enabled) return;
    void cleanupDownloadedApk();
    void check(false);
  }, [enabled, check]);

  return <UpdateModal {...modalProps} />;
};
