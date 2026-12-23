import { useCallback, useRef, useState } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useNavigation, usePreventRemove } from '@react-navigation/native';

type ExitAction = Parameters<Parameters<typeof usePreventRemove>[1]>[0]['data']['action'];

/** Menahan keluar dari form yang isiannya belum disimpan (tombol kembali, navigasi). */
export function useExitGuard(isDirty: boolean, onBack: () => void, reset: () => void) {
  const navigation = useNavigation();
  const [open, setOpen] = useState(false);
  const actionRef = useRef<ExitAction | null>(null);

  const requestExit = useCallback(
    (action?: ExitAction) => {
      if (isDirty) {
        actionRef.current = action ?? null;
        setOpen(true);
        return;
      }
      if (action) navigation.dispatch(action);
      else {
        reset();
        onBack();
      }
    },
    [isDirty, navigation, onBack, reset]
  );

  const confirm = () => {
    setOpen(false);
    const action = actionRef.current;
    actionRef.current = null;
    reset();
    // Tombol kembali: tunggu `reset` terpasang supaya penjaga keluar tidak menahan lagi.
    setTimeout(() => (action ? navigation.dispatch(action) : onBack()), 0);
  };

  usePreventRemove(isDirty, ({ data }) => requestExit(data.action));

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        requestExit();
        return true;
      });
      return () => subscription.remove();
    }, [requestExit])
  );

  return {
    requestExit: () => requestExit(),
    dialog: { visible: open, onClose: () => setOpen(false), onConfirm: confirm },
  };
}
