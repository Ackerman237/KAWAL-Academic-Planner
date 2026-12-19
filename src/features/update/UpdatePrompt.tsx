import React, { useEffect } from 'react';
import { UpdateModal } from '../../components/ui/UpdateModal.tsx';
import { cleanupDownloadedApk, isUpdateIgnored } from '../../services/appUpdateService.ts';
import { useAppUpdate } from './useAppUpdate.ts';
import { getAvailableUpdate } from './updateStore.ts';

/**
 * Saat app dibuka: bila sudah diketahui ada versi baru (mis. dari pengecekan di layar Tentang),
 * popup langsung tampil tanpa menunggu internet; lalu cek rilis terbaru (maksimal sekali sehari).
 * Tanpa internet tidak ada pesan galat.
 */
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
