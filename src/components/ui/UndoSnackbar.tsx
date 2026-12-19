import { isTactileEnabled } from '../../features/device/motion.ts';
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { Check, RotateCcw } from 'lucide-react-native';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useMotion } from '../../features/device/useMotion.ts';

export interface UndoSnackbarProps {
  visible: boolean;
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
  durationMs?: number;
}

export const UndoSnackbar: React.FC<UndoSnackbarProps> = ({
  visible,
  message,
  onUndo,
  onDismiss,
  durationMs = 4000,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const motion = useMotion();
  const progressAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const onDismissRef = useRef(onDismiss);
  const onUndoRef = useRef(onUndo);

  onDismissRef.current = onDismiss;
  onUndoRef.current = onUndo;

  useEffect(() => {
    if (visible) {
      progressAnim.setValue(1);
      slideAnim.setValue(50);

      // Slide in dari bawah
      motion.spring(slideAnim, 0, { friction: 8, tension: 80 }).start();

      // Drain progress bar linearly
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();

      // Trigger dismiss ketika timer 4s selesai tanpa di-reset oleh re-render parent
      const timer = setTimeout(() => {
        Animated.timing(slideAnim, {
          toValue: 50,
          duration: motion.ms(180),
          useNativeDriver: true,
        }).start(() => {
          onDismissRef.current();
        });
      }, durationMs);

      return () => {
        clearTimeout(timer);
      };
    }
  }, [visible, durationMs, progressAnim, slideAnim, motion]);

  if (!visible) return null;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.card}>
        <View style={styles.contentRow}>
          <View style={styles.leftInfo}>
            <View style={styles.checkIconBadge}>
              <Check size={11} color={THEME.colors.onMint} strokeWidth={3} />
            </View>
            <Text style={styles.messageText} numberOfLines={1}>
              {message}
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.undoButton,
              pressed && isTactileEnabled() && { transform: [{ translateY: 2 }] },
            ]}
            onPress={() => onUndoRef.current()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Urungkan tindakan penyelesaian tugas"
          >
            <RotateCcw size={11} color={THEME.colors.onPrimary} strokeWidth={2.5} />
            <Text style={styles.undoText}>URUNGKAN</Text>
          </Pressable>
        </View>

        {/* Progress Bar Penyusutan Waktu (Ramping 3px) */}
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
        </View>
      </View>
    </Animated.View>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 12, // Tepat di atas bilah menu navigasi di bawah (tidak menempel di card tugas)
    left: 16,
    right: 16,
    zIndex: 999,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: THEME.colors.paper,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.input,
    overflow: 'hidden',
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7, // Ukuran ramping & compact
    paddingHorizontal: 12,
    gap: 8,
  },
  leftInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  checkIconBadge: {
    width: 18,
    height: 18,
    borderRadius: THEME.shapes.radius.pill,
    backgroundColor: THEME.colors.mint,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
    flex: 1,
  },
  undoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primary,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.micro,
    paddingVertical: 4,
    paddingHorizontal: 8,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.badge.boxShadow,
  },
  undoText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.onPrimary,
    letterSpacing: 0.3,
  },
  progressTrack: {
    height: 3,
    width: '100%',
    backgroundColor: THEME.overlay.tint(0.12),
  },
  progressBar: {
    height: '100%',
    backgroundColor: THEME.colors.coral,
  },
});
