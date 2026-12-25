import React, { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useMotion } from '../../../features/device/useMotion.ts';

const DURATION_MS = 280;
const SHIFT = 24;

/** Isi satu langkah; bergeser masuk dari arah tujuannya. Beri `key` per langkah. `from` 0 = langsung tampil. */
export const StepIn: React.FC<{ from: number; children: React.ReactNode }> = ({ from, children }) => {
  const motion = useMotion();
  const [progress] = useState(() => new Animated.Value(from === 0 || !motion.enabled ? 1 : 0));
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: DURATION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => finished && progress.setValue(1));
    return () => animation.stop();
  }, [progress]);
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [from * SHIFT, 0] });
  return <Animated.View style={{ opacity: progress, transform: [{ translateX }] }}>{children}</Animated.View>;
};
