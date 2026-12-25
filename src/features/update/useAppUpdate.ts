import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import * as Device from 'expo-device';
import { pickApkAsset, type UpdateInfo } from '../../domain/appUpdate.ts';
import { setAvailableUpdate, useAvailableUpdate } from './updateStore.ts';
import {
  checkForUpdate,
  ignoreUpdate,
  installDownloadedApk,
  startApkDownload,
  type ApkDownload,
  type CheckResult,
  type DownloadOutcome,
  type InstallErrorCode,
} from '../../services/appUpdateService.ts';

/** `popup` muncul saat buka app; sisanya lembar dari bawah. */
export type UpdateView = 'popup' | 'offer' | 'downloading' | 'error' | 'ready' | 'latest' | null;

export interface AppUpdateController {
  check: (manual: boolean, opts?: { silent?: boolean }) => Promise<CheckResult['status']>;
  availableTag: string | null;
  info: UpdateInfo | null;
  sizeBytes: number;
  view: UpdateView;
  progress: number;
  errorCode: InstallErrorCode | null;
  ignoreChecked: boolean;
  openPopup: () => void;
  openOffer: () => void;
  toggleIgnore: () => void;
  download: () => void;
  install: () => void;
  close: () => void;
  openGithub: () => void;
}

export function useAppUpdate(): AppUpdateController {
  const info = useAvailableUpdate();
  const [view, setView] = useState<UpdateView>(null);
  const [progress, setProgress] = useState(0);
  const [errorCode, setErrorCode] = useState<InstallErrorCode | null>(null);
  const [ignoreChecked, setIgnoreChecked] = useState(false);
  const job = useRef<ApkDownload | null>(null);
  const alive = useRef(true);

  useEffect(
    () => () => {
      alive.current = false;
      void job.current?.cancel();
    },
    [],
  );

  const open = useCallback((next: UpdateView) => {
    setProgress(0);
    setErrorCode(null);
    setIgnoreChecked(false);
    setView(next);
  }, []);
  const openPopup = useCallback(() => open('popup'), [open]);
  const openOffer = useCallback(() => open('offer'), [open]);

  /** Otomatis: popup bila ada versi baru. Manual: lembar, termasuk "sudah terbaru". */
  const check = useCallback(
    async (manual: boolean, opts?: { silent?: boolean }) => {
      const res = await checkForUpdate({ manual });
      if (!alive.current) return res.status;
      if (res.status === 'upToDate') {
        setAvailableUpdate(null);
        if (manual && !opts?.silent) open('latest');
      }
      if (res.status === 'available') {
        setAvailableUpdate(res.info);
        if (!opts?.silent) open(manual ? 'offer' : 'popup');
      }
      return res.status;
    },
    [open],
  );

  const rememberIgnore = useCallback(() => {
    if (ignoreChecked && info) ignoreUpdate(info.tag);
  }, [ignoreChecked, info]);

  const close = useCallback(() => {
    rememberIgnore();
    void job.current?.cancel();
    job.current = null;
    setView(null);
  }, [rememberIgnore]);

  const finish = (outcome: DownloadOutcome) => {
    if (!alive.current || outcome.status === 'cancelled') return;
    if (outcome.status === 'error') {
      setErrorCode(outcome.code);
      setView('error');
    } else {
      // Pemasang sudah ditutup tanpa memasang: tawarkan "Pasang" tanpa unduh ulang.
      setView('ready');
    }
  };

  const download = async () => {
    if (!info) return;
    rememberIgnore();
    setIgnoreChecked(false);
    setErrorCode(null);
    setProgress(0);
    setView('downloading');
    const next = startApkDownload(info, (f) => {
      if (alive.current) setProgress(f);
    });
    job.current = next;
    const outcome = await next.promise;
    // Unduhan yang sudah dibatalkan atau diganti tidak boleh mengubah tampilan.
    if (job.current !== next) return;
    job.current = null;
    finish(outcome);
  };

  const install = async () => {
    if (info) finish(await installDownloadedApk(info.version));
  };

  const asset = info ? pickApkAsset(info.apks, Device.supportedCpuArchitectures ?? []) : null;

  return {
    check,
    availableTag: info?.tag ?? null,
    info,
    sizeBytes: asset?.sizeBytes ?? 0,
    view,
    progress,
    errorCode,
    ignoreChecked,
    openPopup,
    openOffer,
    toggleIgnore: () => setIgnoreChecked((v) => !v),
    download: () => void download(),
    install: () => void install(),
    close,
    openGithub: () => {
      if (info) void Linking.openURL(info.pageUrl).catch(() => undefined);
    },
  };
}
