import React, { useEffect, useState } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';
import { useSplashDone } from '../../../features/splash/SplashGate.tsx';

/** Jeda sampai tirai splash terangkat, lalu selang antarbagian. */
const START_MS = 350;
const STEP_MS = 110;
const DURATION_MS = 320;
const RISE = 14;

/**
 * Bagian layar yang muncul berurutan sesudah splash buka pertama.
 * Sengaja memakai `Animated` bawaan: gaya Reanimated di layar ini membuat dialog (Modal)
 * tergambar tanpa ukuran.
 */
export const Reveal: React.FC<{ order: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }> = ({
  order,
  style,
  children,
}) => {
  const revealed = useSplashDone();
  const [progress] = useState(() => new Animated.Value(revealed ? 1 : 0));
  useEffect(() => {
    if (!revealed) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: DURATION_MS,
      delay: START_MS + order * STEP_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [revealed, order, progress]);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [RISE, 0] });
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>{children}</Animated.View>;
};
