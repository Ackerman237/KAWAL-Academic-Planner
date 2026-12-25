import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { Check, TriangleAlert } from 'lucide-react-native';
import { useNavBar } from '../useNavBar.ts';
import { getToast, hideToast, subscribeToast } from '../../../features/feedback/toast.ts';
import { useMotion } from '../../../features/device/useMotion.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

/** Dipasang sekali di akar app. Muncul di atas navbar lalu hilang sendiri. */
export const AppToastHost: React.FC = () => {
  const toast = useSyncExternalStore(subscribeToast, getToast);
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, toast: size } = theme.kawal;
  const { clearance } = useNavBar();
  const motion = useMotion();
  const shown = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    shown.setValue(0);
    motion.spring(shown, 1, { friction: 9, tension: 80 }).start();
    const timer = setTimeout(() => {
      Animated.timing(shown, { toValue: 0, duration: motion.ms(size.fadeMs), useNativeDriver: true }).start(() =>
        hideToast(toast.id)
      );
    }, size.durationMs);
    return () => clearTimeout(timer);
  }, [toast, shown, motion, size]);

  if (!toast) return null;
  const Icon = toast.tone === 'alert' ? TriangleAlert : Check;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        toast.tone === 'alert' && styles.alert,
        {
          bottom: clearance,
          opacity: shown,
          transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [size.rise, 0] }) }],
        },
      ]}
    >
      <Icon size={size.icon} color={colors.onPrimary} strokeWidth={3} />
      <Text style={styles.text} numberOfLines={2}>
        {toast.message}
      </Text>
    </Animated.View>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: kawal.size.dialogMaxWidth,
    marginHorizontal: kawal.space.s20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: kawal.space.s8,
    paddingHorizontal: kawal.space.s20,
    paddingVertical: kawal.space.s12,
    borderRadius: kawal.radius.pill,
    // Hijau berhasil, bukan warna utama: di palet Mawar warna utamanya kemerahan.
    backgroundColor: kawal.colors.success,
    ...kawal.shadows.floating,
  },
  // Gagal: merah, supaya tidak terbaca berhasil.
  alert: { backgroundColor: kawal.colors.danger },
  text: { ...kawal.text.buttonSmall, color: kawal.colors.onPrimary, flexShrink: 1 },
});
