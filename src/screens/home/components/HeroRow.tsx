import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { dailyDrop } from '../../../domain/splashDaily.ts';
import { heroDropClock, heroHeight, useHeroDropping } from '../../../features/splash/heroDrop.ts';

interface HeroRowProps {
  /** 0 = baris paling bawah, turun lebih dulu. */
  order: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const DroppingRow: React.FC<HeroRowProps> = ({ order, style, children }) => {
  const drop = useAnimatedStyle(() => ({
    transform: [{ translateY: dailyDrop(order, heroDropClock.value) * Math.max(heroHeight.value, 1) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[style, drop]}>
      {children}
    </Animated.View>
  );
};

/** Satu baris isi sapaan; turun ke tempatnya sesudah splash harian tersambung. */
export const HeroRow: React.FC<HeroRowProps> = (props) =>
  useHeroDropping() ? <DroppingRow {...props} /> : <View style={props.style}>{props.children}</View>;
