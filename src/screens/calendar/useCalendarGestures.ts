import { useCallback, useRef, useState } from 'react';
import { DeviceEventEmitter, type GestureResponderEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '../../theme/ThemeProvider.tsx';
import { NAV_HIDDEN_EVENT } from '../../features/device/navEvents.ts';
import { layoutAnimateNext } from '../../features/device/motion.ts';

/** Navbar disembunyikan setelah layar tidak disentuh sebentar; sentuhan memunculkannya lagi. */
function useIdleNav(delay: number) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback(() => {
    clearTimeout(timer.current);
    DeviceEventEmitter.emit(NAV_HIDDEN_EVENT, false);
  }, []);

  const restart = useCallback(() => {
    show();
    timer.current = setTimeout(() => DeviceEventEmitter.emit(NAV_HIDDEN_EVENT, true), delay);
  }, [show, delay]);

  useFocusEffect(
    useCallback(() => {
      restart();
      return show;
    }, [restart, show])
  );

  return { show, restart };
}

/**
 * Perilaku gulir Kalender: gulir ke bawah menyusutkan kalender jadi satu minggu; menarik ke bawah
 * saat sudah di paling atas membukanya lagi. Menggulir ke atas tanpa mentok tidak mengubah apa pun.
 */
export function useCalendarGestures() {
  const { collapseAt, pullDistance, navIdleMs } = useTheme().theme.kawal.calendar;
  const { show, restart } = useIdleNav(navIdleMs);
  const [collapsed, setCollapsedState] = useState(false);
  const offset = useRef(0);
  const touchStart = useRef(0);
  const drag = useRef<{ native: boolean; startedTop: boolean; leftTop: boolean }>({
    native: false,
    startedTop: false,
    leftTop: false,
  });

  const setCollapsed = useCallback((next: boolean) => {
    setCollapsedState((current) => {
      if (current !== next) layoutAnimateNext();
      return next;
    });
  }, []);

  const rootHandlers = {
    onTouchStart: show,
    onTouchEnd: restart,
    onTouchCancel: restart,
  };

  const scrollHandlers = {
    scrollEventThrottle: 16,
    onTouchStart: (e: GestureResponderEvent) => {
      touchStart.current = e.nativeEvent.pageY;
      drag.current.native = false;
    },
    // Isi yang muat di layar tidak bisa digulir, jadi arah geser dibaca dari sentuhan.
    onTouchMove: (e: GestureResponderEvent) => {
      if (drag.current.native) return;
      const dy = e.nativeEvent.pageY - touchStart.current;
      if (dy <= -pullDistance) setCollapsed(true);
      else if (dy >= pullDistance && offset.current <= 0) setCollapsed(false);
    },
    onScrollBeginDrag: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      drag.current = { native: true, startedTop: e.nativeEvent.contentOffset.y <= 0, leftTop: false };
    },
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      if (y > collapseAt) {
        drag.current.leftTop = true;
        if (y > offset.current) setCollapsed(true);
      }
      offset.current = y;
      restart();
    },
    onScrollEndDrag: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { startedTop, leftTop } = drag.current;
      if (startedTop && !leftTop && e.nativeEvent.contentOffset.y <= 0) setCollapsed(false);
      restart();
    },
  };

  return { collapsed, setCollapsed, rootHandlers, scrollHandlers };
}
