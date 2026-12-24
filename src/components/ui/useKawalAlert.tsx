import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton } from './kawal/AppButton.tsx';
import { AppDialog } from './kawal/AppDialog.tsx';
import { playSound } from '../../features/sound/soundEngine.ts';

export interface KawalAlertOptions {
  title: string;
  message: string;
}

/** Dialog pemberitahuan satu tombol. */
export function useKawalAlert() {
  const { t } = useTranslation();
  const [options, setOptions] = useState<KawalAlertOptions | null>(null);

  const showAlert = useCallback((next: KawalAlertOptions) => {
    playSound('warn');
    setOptions(next);
  }, []);
  const close = () => setOptions(null);

  const alertElement = (
    <AppDialog
      visible={options !== null}
      onClose={close}
      closeLabel={t('actions.understood')}
      title={options?.title ?? ''}
      message={options?.message || undefined}
    >
      <AppButton title={t('actions.understood')} size="md" onPress={close} />
    </AppDialog>
  );

  return { showAlert, alertElement };
}
