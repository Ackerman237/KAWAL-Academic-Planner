import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { UpdateModalProps, UpdatePhase } from '../../components/ui/UpdateModal.tsx';
import { formatApkSize, pickApkAsset } from '../../domain/appUpdate.ts';
import { setAvailableUpdate, useAvailableUpdate } from './updateStore.ts';
import {
  checkForUpdate,
  ignoreUpdate,
  startApkDownload,
  type ApkDownload,
  type CheckResult,
  type InstallErrorCode,
} from '../../services/appUpdateService.ts';
import * as Device from 'expo-device';

export interface AppUpdateController {
  /** Jalankan pengecekan; hasilnya dikembalikan supaya pemanggil manual bisa memberi tahu pengguna. */
  check: (manual: boolean, opts?: { silent?: boolean }) => Promise<CheckResult['status']>;
  /** Tag versi baru yang sudah ditemukan (null bila belum ada), untuk penanda di layar Tentang. */
  availableTag: string | null;
  /** Buka lagi popup pembaruan untuk versi yang sudah ditemukan. */
  reopen: () => void;
  modalProps: UpdateModalProps;
}

export function useAppUpdate(): AppUpdateController {
  const { t } = useTranslation();
  // Info versi baru dipakai bersama semua layar (titik merah, Tentang, popup).
  const info = useAvailableUpdate();
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<UpdatePhase>('available');
  const [progress, setProgress] = useState(0);
  const [errorCode, setErrorCode] = useState<InstallErrorCode | null>(null);
  const [ignoreChecked, setIgnoreChecked] = useState(false);
  const download = useRef<ApkDownload | null>(null);
  const alive = useRef(true);

  useEffect(
    () => () => {
      alive.current = false;
      void download.current?.cancel();
    },
    [],
  );

  const check = useCallback(async (manual: boolean, opts?: { silent?: boolean }) => {
    const res = await checkForUpdate({ manual });
    if (!alive.current) return res.status;
    if (res.status === 'upToDate') setAvailableUpdate(null);
    if (res.status === 'available') {
      setAvailableUpdate(res.info);
      setPhase('available');
      setProgress(0);
      setErrorCode(null);
      setIgnoreChecked(false);
      if (!opts?.silent) setVisible(true);
    }
    return res.status;
  }, []);

  const reopen = useCallback(() => {
    setPhase('available');
    setProgress(0);
    setErrorCode(null);
    setIgnoreChecked(false);
    setVisible(true);
  }, []);

  const rememberIgnore = useCallback(() => {
    if (ignoreChecked && info) ignoreUpdate(info.tag);
  }, [ignoreChecked, info]);

  const onClose = useCallback(() => {
    rememberIgnore();
    void download.current?.cancel();
    download.current = null;
    setVisible(false);
  }, [rememberIgnore]);

  const onInstall = useCallback(async () => {
    if (!info) return;
    rememberIgnore();
    setErrorCode(null);
    setProgress(0);
    setPhase('downloading');
    const job = startApkDownload(info, (f) => {
      if (alive.current) setProgress(f);
    });
    download.current = job;
    const outcome = await job.promise;
    if (download.current === job) download.current = null;
    if (!alive.current || outcome.status === 'cancelled') return;
    if (outcome.status === 'error') {
      setErrorCode(outcome.code);
      setPhase('error');
    } else {
      // Pemasang Android sudah terbuka; kalau pengguna membatalkannya, popup tetap bisa dipakai lagi.
      setPhase('available');
    }
  }, [info, rememberIgnore]);

  const onOpenGithub = useCallback(() => {
    if (info) void Linking.openURL(info.pageUrl).catch(() => undefined);
  }, [info]);

  const asset = info ? pickApkAsset(info.apks, Device.supportedCpuArchitectures ?? []) : null;

  return {
    check,
    availableTag: info?.tag ?? null,
    reopen,
    modalProps: {
      visible: visible && info !== null,
      version: info?.tag ?? '',
      publishedAt: info?.publishedAt ?? '',
      notes: info?.notes ?? [],
      sizeLabel: asset ? formatApkSize(asset.sizeBytes) : '',
      phase,
      progress,
      errorMessage: errorCode ? t(`update.errors.${errorCode}`) : undefined,
      ignoreChecked,
      onToggleIgnore: () => setIgnoreChecked((v) => !v),
      onInstall: () => void onInstall(),
      onClose,
      onOpenGithub,
    },
  };
}
