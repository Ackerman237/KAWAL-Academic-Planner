import React from 'react';
import { Pressable as RNPressable, type PressableProps, type View } from 'react-native';
import { playSound } from '../../features/sound/soundEngine.ts';

export interface KawalPressableProps extends PressableProps {
  silent?: boolean;
}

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
