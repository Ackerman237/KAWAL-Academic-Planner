import React from 'react';
import Svg, { Text as SvgText } from 'react-native-svg';
import { SPLASH_COLORS as C, SPLASH_FONTS } from '../splash.styles.ts';

export interface SplashLetterProps {
  char: string;
  /** Ukuran huruf dalam piksel (132 satuan desain x skala layar). */
  size: number;
  /** Lebar dan tinggi kotak huruf dalam piksel. */
  width: number;
  height: number;
  /** Jarak garis dasar huruf dari tepi atas kotak, dalam piksel. */
  baseline: number;
}

/**
 * Satu huruf wordmark. Desain memakai Space Grotesk bobot 900, sedangkan font yang tersedia
 * paling tebal 700, jadi tebalnya ditambah dengan garis tepi warna tinta. Besarnya
 * (ukuran / 32) sama dengan tebal semu yang dipakai mesin render SVG pada desain.
 */
export const SplashLetter: React.FC<SplashLetterProps> = ({ char, size, width, height, baseline }) => (
  <Svg width={width} height={height}>
    <SvgText
      x={width / 2}
      y={baseline}
      textAnchor="middle"
      fontFamily={SPLASH_FONTS.headline}
      fontSize={size}
      fill={C.ink}
      stroke={C.ink}
      strokeWidth={size / 32}
    >
      {char}
    </SvgText>
  </Svg>
);
