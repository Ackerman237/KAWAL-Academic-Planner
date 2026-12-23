import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton, AppDialog } from '../../../components/ui/kawal/index.ts';

export function ExitDialog({
  title,
  visible,
  onClose,
  onConfirm,
}: {
  title: string;
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AppDialog visible={visible} onClose={onClose} closeLabel={t('form.continueFilling')} title={title} message={t('form.unsaved')}>
      <AppButton title={t('form.cancelExit')} variant="danger" size="md" onPress={onConfirm} />
      <AppButton title={t('form.continueFilling')} variant="secondary" size="md" onPress={onClose} />
    </AppDialog>
  );
}

/** Pemberitahuan satu tombol: "tersimpan" dan "gagal menyimpan". */
export function MessageDialog({
  title,
  message,
  onDone,
  dismissOnScrim = true,
}: {
  title: string;
  /** `null` berarti dialog tertutup. */
  message: string | null;
  onDone: () => void;
  dismissOnScrim?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <AppDialog
      visible={message !== null}
      onClose={dismissOnScrim ? onDone : () => {}}
      closeLabel={t('actions.understood')}
      title={title}
      message={message ?? undefined}
      dismissOnScrim={dismissOnScrim}
    >
      <AppButton title={t('actions.understood')} size="md" onPress={onDone} />
    </AppDialog>
  );
}

export function NeedCourseDialog({
  visible,
  message,
  onCreate,
  onClose,
}: {
  visible: boolean;
  message: string;
  onCreate: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AppDialog visible={visible} onClose={onClose} closeLabel={t('actions.back')} title={t('form.courseNeeded')} message={message}>
      <AppButton title={t('form.createCourse')} size="md" onPress={onCreate} />
      <AppButton title={t('actions.back')} variant="secondary" size="md" onPress={onClose} />
    </AppDialog>
  );
}
