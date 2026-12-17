import React from 'react';
import { Pressable as RNPressable, type PressableProps, type View } from 'react-native';
import { playSound } from '../../features/sound/soundEngine.ts';

export interface KawalPressableProps extends PressableProps {
  /** Matikan suara tap (mis. latar gelap modal atau pembungkus yang bukan tombol). */
  silent?: boolean;
}

/**
 * Pengganti `Pressable` bawaan React Native yang memutar suara tap saat ditekan.
 * API-nya sama persis; pakai ini di semua layar agar seluruh tombol konsisten berbunyi.
 * Tanpa `onPress` tidak ada suara (bukan tombol sungguhan).
 */
export const Pressable = React.forwardRef<View, KawalPressableProps>(
  ({ silent = false, onPress, ...rest }, ref) => (
    <RNPressable
      ref={ref}
      {...rest}
      onPress={
        onPress
          ? (event) => {
              if (!silent) playSound('tap');
              onPress(event);
            }
          : undefined
      }
    />
  )
);
Pressable.displayName = 'KawalPressable';
