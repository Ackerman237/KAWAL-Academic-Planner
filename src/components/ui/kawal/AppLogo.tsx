import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { LOGO } from '../../../domain/logoMark.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

const VIEW_BOX = `0 0 ${LOGO.width} ${LOGO.height}`;
type Box = { x: number; y: number; w: number; h: number; r: number };

export interface LogoPartProps {
  width: number;
}

const Part: React.FC<LogoPartProps & { children: React.ReactNode }> = ({ width, children }) => (
  <Svg width={width} height={(width * LOGO.height) / LOGO.width} viewBox={VIEW_BOX}>
    {children}
  </Svg>
);

const rect = (box: Box, fill: string, key?: number) => (
  <Rect key={key} x={box.x} y={box.y} width={box.w} height={box.h} rx={box.r} fill={fill} />
);

/** Bagian-bagian logo dipisah supaya splash bisa menggerakkannya sendiri-sendiri. */
export const LogoCard: React.FC<LogoPartProps> = ({ width }) => {
  const { alarm } = useTheme().theme.kawal;
  return <Part width={width}>{rect(LOGO.card, alarm.screen.accent)}</Part>;
};

export const LogoRings: React.FC<LogoPartProps> = ({ width }) => {
  const { alarm } = useTheme().theme.kawal;
  return (
    <Part width={width}>
      <G>{LOGO.rings.map((ring, i) => rect(ring, alarm.screen.accent, i))}</G>
      <G>{LOGO.holes.map((hole, i) => rect(hole, alarm.screen.bg, i))}</G>
    </Part>
  );
};

export const LogoLetter: React.FC<LogoPartProps & { tone: 'ink' | 'accent' }> = ({ width, tone }) => {
  const { alarm } = useTheme().theme.kawal;
  return (
    <Part width={width}>
      <Path d={LOGO.kPath} fill={tone === 'ink' ? alarm.screen.bg : alarm.screen.accent} />
    </Part>
  );
};

/** Logo di kotak hijau tua (layar Tentang, 20:3152). */
export const AppLogo: React.FC = () => {
  const styles = useThemedStyles(createStyles);
  const { about } = useTheme().theme.kawal;
  const width = about.logoMark;
  return (
    <View style={styles.box}>
      <View style={{ width, height: (width * LOGO.height) / LOGO.width }}>
        <View style={StyleSheet.absoluteFill}>
          <LogoCard width={width} />
        </View>
        <View style={StyleSheet.absoluteFill}>
          <LogoRings width={width} />
        </View>
        <View style={StyleSheet.absoluteFill}>
          <LogoLetter width={width} tone="ink" />
        </View>
      </View>
    </View>
  );
};

const createStyles = ({ kawal }: AppTheme) =>
  StyleSheet.create({
    box: {
      width: kawal.about.logo,
      height: kawal.about.logo,
      borderRadius: kawal.about.logoRadius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: kawal.alarm.screen.bg,
    },
  });
