import { useEffect } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { WIDGET_DONE_EVENT } from '../device/navEvents.ts';

/** Baca ulang data layar setelah tugas dicentang dari widget. */
export function useWidgetDone(refresh: () => void): void {
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(WIDGET_DONE_EVENT, refresh);
    return () => sub.remove();
  }, [refresh]);
}
