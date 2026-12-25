import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { edgeShadowStrokes, notchEdge } from '../../../domain/navShape.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from './navBar.styles.ts';

interface MergedBarProps {
  height: number;
  /** Dua tab di kiri dan dua di kanan tombol tambah. */
  groups: { active: boolean; button: React.ReactNode }[][];
}

/** Bilah menempel di tepi bawah dengan cekungan untuk tombol tambah (44:3935). */
export function MergedBar({ height, groups }: MergedBarProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, border, nav, shadows } = useTheme().theme.kawal;
  const { width } = useWindowDimensions();
  const shadow = shadows.mergedBar;
  // Kanvas lebih tinggi dari bilah supaya bayangannya muat.
  const room = shadow.blur + shadow.lift;
  const total = height + room;
  const edge = notchEdge(width, width / 2, room + border.thin / 2);
  return (
    <View style={[styles.bar, { height }]}>
      <Svg width={width} height={total} viewBox={`0 0 ${width} ${total}`} style={[styles.barShape, { top: -room }]} pointerEvents="none">
        {edgeShadowStrokes(shadow).map((layer) => (
          <Path key={layer.width} d={edge} stroke={shadow.color} strokeOpacity={layer.opacity} strokeWidth={layer.width} fill="none" />
        ))}
        <Path d={`${edge} V${total} H0 Z`} fill={colors.surface} />
        <Path d={edge} stroke={colors.line} strokeWidth={border.thin} fill="none" />
      </Svg>
      <View style={styles.barTabs} accessibilityRole="tablist">
        {groups.map((tabs, side) => (
          <View
            key={side}
            style={[
              styles.barGroup,
              { width: (width - nav.merged.notch) / 2 },
              !tabs.some((tab) => tab.active) && styles.barGroupIdle,
            ]}
          >
            {tabs.map((tab) => tab.button)}
          </View>
        ))}
      </View>
    </View>
  );
}
