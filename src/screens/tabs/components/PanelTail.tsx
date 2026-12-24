import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../../theme/ThemeProvider.tsx';

// Bentuk ekor: kanan 15:709, kiri 44:4491, tengah 44:4317. `edge` hanya sisi yang bergaris;
// `fill` menutup sudut kartu saja supaya isi kartu tidak tertimpa.
const SHAPES = {
  RIGHT: {
    fill: 'M53.5 2 C53.5 17.5 42.5 31.2 22 44 L2 30.5 V29 H26 A26.5 26.5 0 0 0 52.5 2.5 Z',
    edge: 'M2 30.5 L22 44 C42.5 31.2 53.5 17.5 53.5 2',
  },
  LEFT: {
    fill: 'M2.5 2 V24 C2.5 33 5 40 11 46 C22 36 37 30.5 56 30.5 V29 H30 A26.5 26.5 0 0 1 3.5 2.5 Z',
    edge: 'M2.5 2 V24 C2.5 33 5 40 11 46 C22 36 37 30.5 56 30.5',
  },
  CENTER: {
    fill: 'M0 2.5 C14 2.5 18 28 28 28 C38 28 42 2.5 56 2.5 Z',
    edge: 'M0 2.5 C14 2.5 18 28 28 28 C38 28 42 2.5 56 2.5',
  },
} as const;

export function PanelTail({ placement }: { placement: keyof typeof SHAPES }) {
  const { colors, nav } = useTheme().theme.kawal;
  const height =
    placement === 'CENTER' ? nav.merged.tailHeight : placement === 'LEFT' ? nav.tailLeft.height : nav.tail.height;
  const shape = SHAPES[placement];
  return (
    <Svg width={nav.tail.width} height={height} viewBox={`0 0 ${nav.tail.width} ${height}`}>
      <Path d={shape.fill} fill={colors.surface} />
      <Path d={shape.edge} stroke={colors.line} strokeWidth={1} fill="none" />
    </Svg>
  );
}
