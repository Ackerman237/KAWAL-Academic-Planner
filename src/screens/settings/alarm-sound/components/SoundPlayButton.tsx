import React, { useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { Pause, Play } from 'lucide-react-native';
import { Pressable } from '../../../../components/ui/KawalPressable.tsx';
import { useMotion } from '../../../../features/device/useMotion.ts';
import { useTheme, useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../alarmSound.styles.ts';

interface SoundPlayButtonProps {
  playing: boolean;
  label: string;
  onPress: () => void;
}

/** Tombol putar nada; ikonnya berganti halus jadi dua garis tegak selama nadanya berbunyi. */
export function SoundPlayButton({ playing, label, onPress }: SoundPlayButtonProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, alarm } = useTheme().theme.kawal;
  const motion = useMotion();
  const [swap] = useState(() => new Animated.Value(playing ? 1 : 0));

  useEffect(() => {
    const animation = Animated.timing(swap, {
      toValue: playing ? 1 : 0,
      duration: motion.ms(alarm.playSwapMs),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [playing, motion, swap, alarm.playSwapMs]);

  const faded = swap.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  return (
    <Pressable style={styles.rowPlay} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Animated.View style={[styles.rowPlayIcon, { opacity: faded, transform: [{ scale: faded }] }]}>
        <Play size={alarm.rowPlayIcon} color={colors.primary} />
      </Animated.View>
      <Animated.View style={[styles.rowPlayIcon, { opacity: swap, transform: [{ scale: swap }] }]}>
        <Pause size={alarm.rowPlayIcon} color={colors.primary} fill={colors.primary} />
      </Animated.View>
    </Pressable>
  );
}
