import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import { useMotion } from '../../../features/device/useMotion.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppUndoToastProps {
  visible: boolean;
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
  /** Jarak dari bawah layar; dipakai di layar bertab agar tidak tertutup navbar. */
  bottomOffset?: number;
}

/** Notifikasi kecil dengan tombol Urungkan; garis di bawahnya menunjukkan sisa waktu. */
export const AppUndoToast: React.FC<AppUndoToastProps> = ({ visible, message, onUndo, onDismiss, bottomOffset }) => {
  const styles = useThemedStyles(createStyles);
  const { colors, toast } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const motion = useMotion();
  const shown = useRef(new Animated.Value(0)).current;
  const left = useRef(new Animated.Value(1)).current;
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  useEffect(() => {
    if (!visible) return undefined;
    shown.setValue(0);
    left.setValue(1);
    motion.spring(shown, 1, { friction: 9, tension: 80 }).start();
    Animated.timing(left, {
      toValue: 0,
      duration: toast.undoMs,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
    const timer = setTimeout(() => {
      Animated.timing(shown, { toValue: 0, duration: motion.ms(toast.fadeMs), useNativeDriver: true }).start(() =>
        dismiss.current()
      );
    }, toast.undoMs);
    return () => clearTimeout(timer);
  }, [visible, shown, left, motion, toast]);

  if (!visible) return null;

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        bottomOffset !== undefined && { bottom: bottomOffset },
        {
          opacity: shown,
          transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [toast.rise, 0] }) }],
        },
      ]}
    >
      <View style={styles.row}>
        <Check size={toast.icon} color={colors.onPrimary} strokeWidth={3} />
        <Text style={styles.text} numberOfLines={1}>
          {message}
        </Text>
        <Pressable style={styles.button} onPress={onUndo} accessibilityRole="button">
          <Text style={styles.buttonText}>{t('actions.undo')}</Text>
        </Pressable>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.left, { transform: [{ scaleX: left }] }]} />
      </View>
    </Animated.View>
  );
};

const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, shadows, size, space, text, toast } = kawal;
  return StyleSheet.create({
    toast: {
      position: 'absolute',
      left: space.s20,
      right: space.s20,
      bottom: space.s12,
      maxWidth: size.dialogMaxWidth,
      alignSelf: 'center',
      overflow: 'hidden',
      borderRadius: radius.md,
      backgroundColor: colors.primary,
      ...shadows.floating,
    },
    row: {
      minHeight: toast.undoHeight,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s8,
      paddingLeft: space.s16,
      paddingRight: space.s8,
    },
    text: { ...text.buttonSmall, flex: 1, color: colors.onPrimary },
    button: {
      height: size.touch,
      justifyContent: 'center',
      paddingHorizontal: space.s12,
    },
    buttonText: { ...text.buttonSmall, color: colors.onPrimary, textDecorationLine: 'underline' },
    track: { height: toast.undoTrack, backgroundColor: colors.onPrimaryFaint },
    left: { height: toast.undoTrack, backgroundColor: colors.onPrimary, transformOrigin: 'left' },
  });
};
