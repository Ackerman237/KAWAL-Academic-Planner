import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { styles } from '../splash.styles.ts';

export interface SplashBoxProps {
  width: number;
  height: number;
  radius: number;
  border: number;
  /** Geser bayangan keras (tanpa blur). */
  shadow: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  /** Lapisan di atas garis tepi (mis. garis merah jadwal bentrok). */
  overlay?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Kotak neo-brutalist untuk ilustrasi splash: garis tepi tinta dan bayangan keras berupa
 * lapisan tinta di belakang. Tidak memakai Card tema karena splash selalu berpalet terang
 * dan ukurannya mengikuti skala bingkai splash.
 */
export const SplashBox: React.FC<SplashBoxProps> = ({
  width,
  height,
  radius,
  border,
  shadow,
  color,
  style,
  overlay,
  children,
}) => (
  <View style={{ width: width + shadow, height: height + shadow }}>
    <View
      style={[styles.boxShadow, { left: shadow, top: shadow, width, height, borderRadius: radius }]}
    />
    <View
      style={[
        styles.boxBody,
        { width, height, borderRadius: radius, borderWidth: border, backgroundColor: color },
        style,
      ]}
    >
      {children}
    </View>
    {overlay}
  </View>
);
