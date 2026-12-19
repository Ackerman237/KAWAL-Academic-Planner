import React, { useEffect, useRef } from 'react';
import { Animated, Keyboard, Modal, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from './KawalPressable.tsx';
import { THEME, type AppTheme } from '../../theme/tokens.ts';
import { useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useDeviceTier } from '../../features/device/useDeviceTier.ts';
import { ModalHeader } from './ModalHeader.tsx';

export interface KawalSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** Pengganti judul teks di header (mis. badge peringatan). */
  headerLeft?: React.ReactNode;
  closeLabel: string;
  /** Dipanggil setelah animasi keluar selesai dan sheet benar-benar hilang. */
  onClosed?: () => void;
  /** Tombol aksi yang menempel di bawah, di luar area scroll. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Sheet bawah bentuk utama popup (mengikuti design-refs action-sheet-peringatan-bentrok):
 * latar paper, garis atas 2px, radius atas 10, handle pil, header dengan tombol tutup 32px.
 * Isi panjang di-scroll; `footer` tetap terlihat di bawah.
 */
export const KawalSheet: React.FC<KawalSheetProps> = ({
  visible,
  onClose,
  title,
  headerLeft,
  closeLabel,
  onClosed,
  footer,
  children,
}) => {
  const styles = useThemedStyles(createStyles);
  const { capabilities } = useDeviceTier();
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = React.useState(visible);
  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;

  useEffect(() => {
    // Durasi minimal 1: driver native Android bisa menahan transform di nilai awal saat 0.
    if (visible) {
      setMounted(true);
      Animated.timing(slide, {
        toValue: 1,
        duration: Math.max(1, capabilities.sheetDuration.in),
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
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

  // Manifest memakai adjustPan dan jendela Modal mewarisinya: sistem sendiri menggeser seluruh jendela
  // setinggi keyboard. Jangan menaikkan sheet manual (terangkat dua kali, sheet melayang). Cukup batasi
  // tinggi sheet agar setelah digeser sistem, header-nya tetap terlihat di bawah status bar.
  const [keyboardHeight, setKeyboardHeight] = React.useState(0);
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

  // Kolom yang fokus diselaraskan ke posisi nyaman dibaca (ada ruang di atasnya, label tetap terlihat),
  // bukan sekadar "asal kelihatan" di tepi area scroll.
  const scrollRef = useRef<ScrollView>(null);
  const scrollYRef = useRef(0);
  const alignFocusedInput = React.useCallback(() => {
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
    screenHeight * THEME.modal.sheetMaxHeight,
    screenHeight - keyboardHeight - insets.top - 16,
  );
  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [maxHeight, 0] });

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.scrim, { opacity: slide }]}>
          <Pressable silent style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={closeLabel} />
        </Animated.View>
        <Animated.View style={[styles.sheet, { maxHeight, transform: [{ translateY }] }]}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>
          <ModalHeader title={title} left={headerLeft} onClose={onClose} closeLabel={closeLabel} />
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, keyboardHeight > 0 && styles.scrollContentKeyboard]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(e) => {
              scrollYRef.current = e.nativeEvent.contentOffset.y;
            }}
            // Pindah antar kolom saat keyboard sudah terbuka: selaraskan lagi setelah fokus berpindah.
            onTouchEnd={() => {
              if (keyboardHeight > 0) setTimeout(alignFocusedInput, 150);
            }}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
};

const PAD = THEME.modal.sheetPadding;
// Jarak nyaman kolom fokus dari tepi atas / bawah area scroll (label di atas kolom ikut terlihat).
const FOCUS_TOP_GAP = 48;
const FOCUS_BOTTOM_GAP = 48;

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: THEME.overlay.ink(THEME.modal.scrim),
  },
  sheet: {
    backgroundColor: THEME.colors.paper,
    borderTopWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderTopLeftRadius: THEME.modal.sheetRadius,
    borderTopRightRadius: THEME.modal.sheetRadius,
    paddingTop: PAD.top,
    paddingHorizontal: PAD.horizontal,
    paddingBottom: PAD.bottom,
    boxShadow: THEME.shadows.sheetTop.boxShadow,
  },
  handleWrap: {
    alignItems: 'center',
    marginBottom: 16,
  },
  handle: {
    width: THEME.modal.handle.width,
    height: THEME.modal.handle.height,
    borderRadius: THEME.shapes.radius.pill,
    backgroundColor: THEME.colors.ink,
  },
  scroll: {
    flexGrow: 0,
    marginTop: 12,
  },
  scrollContent: {
    gap: 12,
  },
  // Ruang ekstra di bawah agar kolom paling bawah pun bisa digulir ke posisi nyaman.
  scrollContentKeyboard: {
    paddingBottom: 120,
  },
  footer: {
    marginTop: 16,
  },
});
