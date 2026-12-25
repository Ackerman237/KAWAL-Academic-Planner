import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { isSameAlarmSound, soundPreviewAction, type AlarmSoundChoice, type SoundPreview } from '../../../domain/alarmSound.ts';
import {
  onNativeSoundPreviewEnded,
  pauseNativeSoundPreview,
  previewNativeSound,
  resumeNativeSoundPreview,
  stopNativeSoundPreview,
} from '../../../services/nativeAlarm.ts';

/** Contoh nada: diputar penuh sekali, bisa dijeda lalu dilanjutkan. */
export function useSoundPreview() {
  const [preview, setPreview] = useState<SoundPreview | null>(null);
  const latest = useRef<SoundPreview | null>(null);

  const update = useCallback((next: SoundPreview | null) => {
    latest.current = next;
    setPreview(next);
  }, []);

  const play = useCallback(async (choice: AlarmSoundChoice) => {
    const started: SoundPreview = { choice, paused: false };
    update(started);
    const ok = await previewNativeSound(choice);
    if (!ok && latest.current === started) update(null);
  }, [update]);

  const pause = useCallback(() => {
    const current = latest.current;
    if (!current || current.paused) return;
    update({ ...current, paused: true });
    void pauseNativeSoundPreview();
  }, [update]);

  const toggle = useCallback(async (choice: AlarmSoundChoice) => {
    const action = soundPreviewAction(latest.current, choice);
    if (action === 'pause') return pause();
    if (action === 'play') return play(choice);
    const resumed: SoundPreview = { choice, paused: false };
    update(resumed);
    const ok = await resumeNativeSoundPreview();
    if (!ok && latest.current === resumed) await play(choice);
  }, [pause, play, update]);

  const stop = useCallback(() => {
    update(null);
    void stopNativeSoundPreview();
  }, [update]);

  useEffect(() => {
    const offEnded = onNativeSoundPreviewEnded(({ source, value }) => {
      const current = latest.current?.choice;
      if (current && current.source === source && current.value === value) update(null);
    });
    // Nadanya bisa panjang: jangan terus berbunyi saat aplikasinya ditinggalkan.
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'background') pause();
    });
    return () => {
      offEnded();
      appState.remove();
      void stopNativeSoundPreview();
    };
  }, [pause, update]);

  const isPlaying = (choice: AlarmSoundChoice) =>
    preview !== null && !preview.paused && isSameAlarmSound(preview.choice, choice);

  return { isPlaying, play, toggle, stop };
}
