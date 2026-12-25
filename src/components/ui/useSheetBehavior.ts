import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, ScrollView, TextInput, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider.tsx';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';

const FOCUS_TOP_GAP = 48;
const FOCUS_BOTTOM_GAP = 48;

// Perilaku lembar bawah (geser masuk/keluar, keyboard, gulir ke isian aktif) untuk AppSheet.
export function useSheetBehavior(visible: boolean, onClosed?: () => void) {
  const { capabilities } = useDeviceTier();
  const { size } = useTheme().theme.kawal;
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(slide, {
        toValue: 1,
        duration: Math.max(1, capabilities.sheetDuration.in),
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
      // Tanpa ini kabar 'keyboard tertutup' tidak terkirim saat lembar ditutup selagi mengetik.
      Keyboard.dismiss();
      Animated.timing(slide, {
        toValue: 0,
        duration: Math.max(1, capabilities.sheetDuration.out),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          setMounted(false);
          onClosedRef.current?.();
        }
      });
    }
  }, [visible, mounted, slide, capabilities.sheetDuration.in, capabilities.sheetDuration.out]);

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    if (!visible) return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
      setKeyboardHeight(0);
    };
  }, [visible]);

  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const alignFocusedInput = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput?.() as any;
    const scroller = scrollRef.current as any;
    if (!input?.measureInWindow || !scroller?.measureInWindow) return;
    scroller.measureInWindow((_sx: number, sy: number, _sw: number, sh: number) => {
      input.measureInWindow((_ix: number, iy: number, _iw: number, ih: number) => {
        const top = iy - sy;
        const comfortTop = FOCUS_TOP_GAP;
        const comfortBottom = sh - ih - FOCUS_BOTTOM_GAP;
        if (top >= comfortTop && top <= comfortBottom) return;
        scrollRef.current?.scrollTo({ y: Math.max(0, scrollYRef.current + top - comfortTop), animated: true });
      });
    });
  }, []);
  useEffect(() => {
    if (keyboardHeight <= 0) return;
    const id = setTimeout(alignFocusedInput, 120);
    return () => clearTimeout(id);
  }, [keyboardHeight, alignFocusedInput]);

  const maxHeight = Math.min(
    screenHeight * size.sheetMax,
    screenHeight - keyboardHeight - insets.top - 16,
  );
  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [maxHeight, 0] });

  return { mounted, slide, translateY, maxHeight, keyboardHeight, scrollRef, scrollYRef, alignFocusedInput };
}
