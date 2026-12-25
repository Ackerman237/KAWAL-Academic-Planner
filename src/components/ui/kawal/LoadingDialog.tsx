import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { LOADER_ARC, LOADER_K, LOADER_STROKE, loaderPath, loaderTrailOpacity } from '../../../domain/loaderShape.ts';
import { AppButton } from './AppButton.tsx';
import { useMotion } from '../../../features/device/useMotion.ts';
import { modalAnimation } from '../../../features/device/motion.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Huruf K yang melebur dan berputar, diikuti satu bayangan tipis. */
export const KawalLoader: React.FC = () => {
  const { colors, loader } = useTheme().theme.kawal;
  const motion = useMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!motion.enabled) return;
    progress.value = 0;
    progress.value = withRepeat(withTiming(1, { duration: loader.duration, easing: Easing.linear }), -1);
  }, [motion.enabled, loader.duration, progress]);

  const main = useAnimatedProps(() => ({ d: loaderPath(progress.value, LOADER_K, LOADER_ARC) }));
  const trail = useAnimatedProps(() => ({
    d: loaderPath(progress.value, LOADER_K, LOADER_ARC, loader.trailLag),
    strokeOpacity: loaderTrailOpacity(progress.value),
  }));

  return (
    <Svg width={loader.size} height={loader.size} viewBox="0 0 100 100">
      <AnimatedPath animatedProps={trail} stroke={colors.primarySoft} strokeWidth={LOADER_STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <AnimatedPath animatedProps={main} stroke={colors.primary} strokeWidth={LOADER_STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
};

/** Menutup layar selama proses yang tidak boleh diganggu. */
export const LoadingDialog: React.FC<{
  visible: boolean;
  label: string;
  cancelLabel: string;
  /** Diisi hanya selama proses masih aman dibatalkan; tombolnya muncul kalau prosesnya lama. */
  onCancel?: () => void;
  onClose?: () => void;
}> = ({ visible, label, cancelLabel, onCancel, onClose }) => {
  const styles = useThemedStyles(createStyles);
  const { loader } = useTheme().theme.kawal;
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setSlow(false);
    const id = setTimeout(() => setSlow(true), loader.cancelAfter);
    return () => clearTimeout(id);
  }, [visible, loader.cancelAfter]);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType={modalAnimation('fade')}
      onRequestClose={onClose ?? (() => undefined)}
    >
      <View style={styles.overlay}>
        <View style={styles.card} accessibilityRole="progressbar" accessibilityLabel={label}>
          <KawalLoader />
          <Text style={styles.label}>{label}</Text>
          {slow && onCancel && <AppButton title={cancelLabel} variant="secondary" size="sm" onPress={onCancel} />}
        </View>
      </View>
    </Modal>
  );
};

const createStyles = ({ kawal }: AppTheme) =>
  StyleSheet.create({
    overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: kawal.scrim },
    card: {
      alignItems: 'center',
      gap: kawal.loader.gap,
      padding: kawal.loader.padding,
      borderRadius: kawal.radius.lg,
      backgroundColor: kawal.colors.surface,
      ...kawal.shadows.dialog,
    },
    label: { ...kawal.text.sectionTitle, color: kawal.colors.text },
  });
