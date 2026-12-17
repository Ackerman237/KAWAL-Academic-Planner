import React, { useEffect, useRef } from 'react';
import { Animated, Keyboard, Modal, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { THEME } from '../../theme/tokens.ts';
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
  const { capabilities } = useDeviceTier();
  const { height: screenHeight } = useWindowDimensions();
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

  // Modal RN berjendela sendiri: keyboard tidak otomatis menaikkan sheet, jadi naikkan manual.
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

  const maxHeight = Math.min(
    screenHeight * THEME.modal.sheetMaxHeight,
    screenHeight - keyboardHeight - 40,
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
        <Animated.View style={[styles.sheet, { maxHeight, marginBottom: keyboardHeight, transform: [{ translateY }] }]}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>
          <ModalHeader title={title} left={headerLeft} onClose={onClose} closeLabel={closeLabel} />
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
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

const styles = StyleSheet.create({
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
  footer: {
    marginTop: 16,
  },
});
