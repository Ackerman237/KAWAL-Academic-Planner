import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { DeviceVolumes, VolumeStream } from '../../../domain/volume.ts';
import { getDeviceVolumes, setDeviceVolume } from '../../../services/nativeAlarm.ts';

/** Volume HP; `null` bila tidak bisa dibaca. `onBlocked` dipanggil saat HP menolak perubahannya. */
export function useDeviceVolumes(onBlocked: () => void) {
  const [volumes, setVolumes] = useState<DeviceVolumes | null>(null);
  const ticket = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++ticket.current;
    const current = await getDeviceVolumes();
    if (mine === ticket.current) setVolumes(current);
  }, []);

  useEffect(() => {
    void refresh();
    // Volumenya bisa diubah dari luar aplikasi.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => {
      ticket.current++;
      subscription.remove();
    };
  }, [refresh]);

  const change = async (stream: VolumeStream, value: number) => {
    const mine = ++ticket.current;
    setVolumes((now) => now && { ...now, [stream]: { ...now[stream], value } });
    const actual = await setDeviceVolume(stream, value);
    if (mine !== ticket.current) return;
    if (actual) setVolumes(actual);
    if (actual?.[stream].value !== value) onBlocked();
  };

  return { volumes, change };
}
