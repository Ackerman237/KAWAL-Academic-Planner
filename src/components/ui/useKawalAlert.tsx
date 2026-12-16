import React, { useCallback, useState } from 'react';
import { KawalConfirmModal } from './KawalConfirmModal.tsx';

export interface KawalAlertOptions {
  title: string;
  message: string;
  variant?: 'warning' | 'danger' | 'info' | 'success';
  /** Label tombol tunggal. Default: 'Mengerti' (atau 'OK' untuk success). */
  buttonLabel?: string;
  /** Dipanggil setelah pengguna menutup dialog. */
  onClose?: () => void;
}

/**
 * Pengganti Alert.alert bawaan: dialog Neo-Brutalist satu tombol.
 * Pakai: `const { showAlert, alertElement } = useKawalAlert();` lalu render
 * `{alertElement}` di JSX layar dan panggil `showAlert({ title, message })`.
 */
export function useKawalAlert() {
  const [options, setOptions] = useState<KawalAlertOptions | null>(null);

  const showAlert = useCallback((opts: KawalAlertOptions) => {
    setOptions(opts);
  }, []);

  const handleClose = useCallback(() => {
    const onClose = options?.onClose;
    setOptions(null);
    onClose?.();
  }, [options]);

  const alertElement = (
    <KawalConfirmModal
      visible={options !== null}
      title={options?.title ?? ''}
      message={options?.message ?? ''}
      variant={options?.variant ?? 'warning'}
      confirmLabel={options?.buttonLabel ?? (options?.variant === 'success' ? 'OK' : 'Mengerti')}
      onCancel={handleClose}
      onConfirm={handleClose}
    />
  );

  return { showAlert, alertElement };
}
