import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../../theme/ThemeProvider.tsx';

export type FadeEdge = 'top' | 'bottom' | 'left' | 'right';

// Arah gradasi: dari tepi (pekat) ke dalam isi (bening).
const DIRECTION = {
  top: { x1: '0', y1: '0', x2: '0', y2: '1' },
  bottom: { x1: '0', y1: '1', x2: '0', y2: '0' },
  left: { x1: '0', y1: '0', x2: '1', y2: '0' },
  right: { x1: '1', y1: '0', x2: '0', y2: '0' },
} as const;

/** Lapisan memudar di tepi area geser, supaya isi tidak terpotong tegas. Tidak menangkap sentuhan. */
export function EdgeFade({ edge, color }: { edge: FadeEdge; color?: string }) {
  const { colors, fade } = useTheme().theme.kawal;
  const id = `fade${useId().replace(/\W/g, '')}`;
  const fill = color ?? colors.bg;
  const vertical = edge === 'top' || edge === 'bottom';

  return (
    <View
      pointerEvents="none"
      style={[styles.base, vertical ? styles.wide : styles.tall, { [edge]: 0 }, vertical ? { height: fade.size } : { width: fade.size }]}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} {...DIRECTION[edge]}>
            <Stop offset="0" stopColor={fill} stopOpacity="1" />
            <Stop offset="0.4" stopColor={fill} stopOpacity="0.75" />
            <Stop offset="1" stopColor={fill} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { position: 'absolute' },
  wide: { left: 0, right: 0 },
  tall: { top: 0, bottom: 0 },
});
