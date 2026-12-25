import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TriangleAlert } from 'lucide-react-native';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../components/ui/kawal/AppDialog.tsx';
import { getActiveAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { appStorage } from '../../data/storage/appStorage.ts';
import { checkAlarmReadiness } from '../../services/alarmReadiness.ts';
import { isFullScreenAlarmEnabled, openFullScreenAlarmSettings } from '../../services/nativeAlarm.ts';
import { useTheme } from '../../theme/ThemeProvider.tsx';

const ASKED_KEY = 'permissions.fullScreenAsked';
/** Beri waktu Beranda tenang dulu, juga supaya popup pembaruan mendahului. */
const OPEN_DELAY_MS = 1500;

async function shouldAsk(): Promise<boolean> {
  if (appStorage.getBoolean(ASKED_KEY)) return false;
  if (!getActiveAlarmQueue().some((item) => item.channel === 'ALARM')) return false;
  const [items, wanted] = await Promise.all([checkAlarmReadiness(), isFullScreenAlarmEnabled()]);
  const ok = (id: string) => items.find((item) => item.id === id)?.ok;
  return wanted && ok('notifications') === true && ok('fullScreen') === false;
}

/** Ajakan sekali saja: alarm sudah terjadwal, tetapi Android belum mengizinkan layar penuh. */
export const FullScreenPrompt: React.FC<{ ready: boolean }> = ({ ready }) => {
  const { colors, backup } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const close = () => setVisible(false);

  useEffect(() => {
    if (!ready) return undefined;
    let active = true;
    const id = setTimeout(() => {
      void shouldAsk().then((ask) => {
        if (!ask || !active) return;
        appStorage.setBoolean(ASKED_KEY, true);
        setVisible(true);
      });
    }, OPEN_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(id);
    };
  }, [ready]);

  return (
    <AppDialog
      visible={visible}
      onClose={close}
      closeLabel={t('notif.later')}
      title={t('notif.fullScreenTitle')}
      message={t('notif.fullScreenMessage')}
      icon={<TriangleAlert size={backup.dialogIcon} color={colors.warning} />}
      tone="warning"
    >
      <AppButton
        title={t('notif.fullScreenOpen')}
        size="md"
        onPress={() => {
          close();
          openFullScreenAlarmSettings();
        }}
      />
      <AppButton title={t('notif.later')} variant="secondary" size="md" onPress={close} />
    </AppDialog>
  );
};
