import React from 'react';
import { Animated, Modal, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Pressable } from '../KawalPressable.tsx';
import { useSheetBehavior } from '../useSheetBehavior.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { FadeScrollView } from './FadeScrollView.tsx';

export interface AppSheetProps {
  visible: boolean;
  onClose: () => void;
  onClosed?: () => void;
  closeLabel: string;
  title?: string;
  titleStyle?: StyleProp<TextStyle>;
  /** Gaya area gulir, mis. untuk merapatkannya ke judul. */
  bodyStyle?: StyleProp<ViewStyle>;
  actionLabel?: string;
  onAction?: () => void;
  /** Isi kanan judul selain tautan teks (mis. tombol tutup atau zona waktu). */
  headerRight?: React.ReactNode;
  /** Deretan tombol di dasar lembar; tiap tombol diberi lebar sama lewat `style={{ flex: 1 }}`. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const AppSheet: React.FC<AppSheetProps> = ({
  visible,
  onClose,
  onClosed,
  closeLabel,
  title,
  titleStyle,
  bodyStyle,
  actionLabel,
  onAction,
  headerRight,
  footer,
  children,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme().theme.kawal;
  const { mounted, slide, translateY, maxHeight, keyboardHeight, scrollRef, scrollYRef, alignFocusedInput } =
    useSheetBehavior(visible, onClosed);

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Animated.View style={[styles.scrim, { opacity: slide }]}>
          <Pressable silent style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={closeLabel} />
        </Animated.View>
        <Animated.View style={[styles.sheet, { maxHeight, transform: [{ translateY }] }]}>
          <View style={styles.handle} />
          {title !== undefined && (
            <View style={styles.header}>
              <Text style={[styles.title, titleStyle]}>{title}</Text>
              {actionLabel !== undefined && onAction !== undefined && (
                <Pressable onPress={onAction} accessibilityRole="button" hitSlop={12}>
                  <Text style={styles.action}>{actionLabel}</Text>
                </Pressable>
              )}
              {headerRight}
            </View>
          )}
          <FadeScrollView
            ref={scrollRef}
            style={[styles.scroll, bodyStyle]}
            fadeColor={colors.surface}
            fadeEnd
            contentContainerStyle={[styles.content, keyboardHeight > 0 && styles.contentKeyboard]}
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
          </FadeScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: kawal.scrim },
  sheet: {
    backgroundColor: kawal.colors.surface,
    borderTopLeftRadius: kawal.radius.lg,
    borderTopRightRadius: kawal.radius.lg,
    paddingTop: kawal.space.s12,
    paddingHorizontal: kawal.space.s20,
    paddingBottom: kawal.space.s24,
    gap: 14,
  },
  handle: {
    alignSelf: 'center',
    width: kawal.size.handle.width,
    height: kawal.size.handle.height,
    borderRadius: kawal.radius.pill,
    backgroundColor: kawal.colors.line,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...kawal.text.sheetTitle, color: kawal.colors.text },
  action: { ...kawal.text.buttonSmall, color: kawal.colors.textMuted },
  scroll: { flexGrow: 0 },
  content: { gap: 14 },
  contentKeyboard: { paddingBottom: 120 },
  footer: { flexDirection: 'row', gap: 10 },
});
