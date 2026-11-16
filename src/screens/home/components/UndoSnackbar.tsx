import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Easing } from 'react-native';
import { Check, RotateCcw } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';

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
  const progressAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(60)).current;
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (visible) {
      progressAnim.setValue(1);
      slideAnim.setValue(60);

      // Slide in from bottom
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        friction: 7,
      }).start();

      // Drain progress bar linearly
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: false, // width manipulation needs false
      }).start();

      // Trigger dismiss when timer completes
      timerRef.current = setTimeout(() => {
        onDismiss();
      }, durationMs);

      return () => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
        }
      };
    } else {
      Animated.timing(slideAnim, {
        toValue: 80,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, durationMs, onDismiss, progressAnim, slideAnim]);

  if (!visible) return null;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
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
              <Check size={14} color={THEME.colors.ink} strokeWidth={3} />
            </View>
            <Text style={styles.messageText} numberOfLines={1}>
              {message}
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.undoButton,
              pressed && { transform: [{ scale: 0.93 }] },
            ]}
            onPress={onUndo}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Urungkan tindakan penyelesaian tugas"
          >
            <RotateCcw size={13} color={THEME.colors.ink} strokeWidth={2.5} />
            <Text style={styles.undoText}>URUNGKAN</Text>
          </Pressable>
        </View>

        {/* Progress Bar Penyusutan Waktu */}
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: THEME.spacing.bottomNavClearance - 8,
    left: THEME.spacing.lg,
    right: THEME.spacing.lg,
    zIndex: 999,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    backgroundColor: THEME.colors.paper,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.ink,
    borderRadius: THEME.shapes.radius.card,
    overflow: 'hidden',
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 8,
  },
  leftInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkIconBadge: {
    width: 22,
    height: 22,
    borderRadius: THEME.shapes.radius.pill,
    backgroundColor: THEME.colors.mint,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.ink,
    flex: 1,
  },
  undoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.colors.primary,
    borderWidth: 1.5,
    borderColor: THEME.colors.ink,
    borderRadius: THEME.shapes.radius.micro,
    paddingVertical: 6,
    paddingHorizontal: 10,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  undoText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '800',
    color: THEME.colors.ink,
    letterSpacing: 0.5,
  },
  progressTrack: {
    height: 4,
    width: '100%',
    backgroundColor: 'rgba(23, 23, 23, 0.12)',
  },
  progressBar: {
    height: '100%',
    backgroundColor: THEME.colors.coral,
  },
});
