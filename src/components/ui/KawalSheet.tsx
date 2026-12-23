import React from 'react';
import { Animated, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { THEME, type AppTheme } from '../../theme/tokens.ts';
import { useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useSheetBehavior } from './useSheetBehavior.ts';
import { ModalHeader } from './ModalHeader.tsx';

export interface KawalSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  headerLeft?: React.ReactNode;
  closeLabel: string;
  onClosed?: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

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
  const { mounted, slide, translateY, maxHeight, keyboardHeight, scrollRef, scrollYRef, alignFocusedInput } =
    useSheetBehavior(visible, onClosed);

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
  scrollContentKeyboard: {
    paddingBottom: 120,
  },
  footer: {
    marginTop: 16,
  },
});
