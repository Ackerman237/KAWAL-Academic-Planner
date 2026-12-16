import React, { useCallback, useState } from 'react';
import { KawalConfirmModal } from './KawalConfirmModal.tsx';

export interface KawalAlertOptions {
  title: string;
  message: string;
  variant?: 'warning' | 'danger' | 'info' | 'success';
  /**
   * Jika diisi, dialog menjadi konfirmasi dua tombol (tombol sekunder = batal).
   * Jika kosong, dialog satu tombol seperti Alert.alert biasa.
   */
  cancelLabel?: string;
  /** Label tombol utama. Default: 'Mengerti' (satu tombol), 'OK' (success), 'Lanjutkan' (dua tombol). */
  confirmLabel?: string;
  /** Dipanggil saat tombol utama ditekan pada dialog dua tombol. */
  onConfirm?: () => void;
  /** Dipanggil saat dialog ditutup (satu tombol) atau saat batal ditekan (dua tombol). */
  onClose?: () => void;
}

/**
 * Pengganti Alert.alert bawaan: dialog Neo-Brutalist satu atau dua tombol.
 * Pakai: `const { showAlert, alertElement } = useKawalAlert();` lalu render
 * `{alertElement}` di JSX layar dan panggil `showAlert({ title, message })`.
 */
export function useKawalAlert() {
  const [options, setOptions] = useState<KawalAlertOptions | null>(null);

  const showAlert = useCallback((opts: KawalAlertOptions) => {
    setOptions(opts);
  }, []);

  const handleCancel = useCallback(() => {
    const onClose = options?.onClose;
    setOptions(null);
    onClose?.();
  }, [options]);

  const handleConfirm = useCallback(() => {
    const current = options;
    setOptions(null);
    if (current?.cancelLabel !== undefined) {
      current.onConfirm?.();
    } else {
      current?.onClose?.();
    }
  }, [options]);

  const isTwoButton = options?.cancelLabel !== undefined;
  const defaultConfirm = isTwoButton
    ? 'Lanjutkan'
    : options?.variant === 'success'
      ? 'OK'
      : 'Mengerti';

  const alertElement = (
    <KawalConfirmModal
      visible={options !== null}
      title={options?.title ?? ''}
      message={options?.message ?? ''}
      variant={options?.variant ?? 'warning'}
      cancelLabel={options?.cancelLabel}
      confirmLabel={options?.confirmLabel ?? defaultConfirm}
      onCancel={handleCancel}
      onConfirm={handleConfirm}
    />
  );

  return { showAlert, alertElement };
}
