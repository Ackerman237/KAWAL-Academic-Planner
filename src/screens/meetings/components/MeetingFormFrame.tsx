import React, { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppKeyboardView } from '../../../components/ui/kawal/AppKeyboardView.tsx';
import { useTranslation } from 'react-i18next';
import { AppButton, AppTopBar } from '../../../components/ui/kawal/index.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { showToast } from '../../../features/feedback/toast.ts';
import { ExitDialog, MessageDialog } from '../../add/components/FormDialogs.tsx';
import { useExitGuard } from '../../add/useExitGuard.ts';
import { useGoBack } from '../useMeeting.ts';
import { createStyles } from '../meetings.styles.ts';

const NOTHING = () => undefined;

interface MeetingFormFrameProps {
  title: string;
  saveLabel: string;
  savedToast: string;
  isDirty: boolean;
  /** Mengembalikan `false` bila isian belum sah; melempar bila gagal menyimpan. */
  onSave: () => boolean;
  children: React.ReactNode;
}

/** Kerangka form pertemuan: bilah atas, isi, dan tombol simpan yang menempel di bawah (41:1573). */
export function MeetingFormFrame({ title, saveLabel, savedToast, isDirty, onSave, children }: MeetingFormFrameProps) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const goBack = useGoBack();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const exit = useExitGuard(isDirty && !done, goBack, NOTHING);

  const save = () => {
    if (done) return;
    try {
      if (!onSave()) return;
    } catch (err: any) {
      setError(err?.message || t('taskForm.saveFailed'));
      return;
    }
    // Penjaga keluar dilepas dulu, baru layar ditutup.
    setDone(true);
    setTimeout(() => {
      goBack();
      showToast(savedToast);
    }, 0);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <AppKeyboardView style={styles.form}>
        <AppTopBar variant="form" title={title} onBack={exit.requestExit} backLabel={t('actions.back')} />
        <View style={styles.formBody}>{children}</View>
        <AppButton title={saveLabel} onPress={save} />
      </AppKeyboardView>
      <ExitDialog title={t('meetings.exitTitle')} {...exit.dialog} onConfirm={() => { setDone(true); exit.dialog.onConfirm(); }} />
      <MessageDialog title={t('tasks.saveFailed')} message={error} onDone={() => setError(null)} />
    </SafeAreaView>
  );
}
