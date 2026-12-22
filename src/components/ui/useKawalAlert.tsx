import React, { useCallback, useState } from 'react';
import { KawalConfirmModal } from './KawalConfirmModal.tsx';

export interface KawalAlertOptions {
  title: string;
  message: string;
  variant?: 'warning' | 'danger' | 'info' | 'success';
  cancelLabel?: string;
  confirmLabel?: string;
  onConfirm?: () => void;
  onClose?: () => void;
}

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
