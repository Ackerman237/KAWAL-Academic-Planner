import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { styles } from '../splash.styles.ts';

export interface SplashBoxProps {
  width: number;
  height: number;
  radius: number;
  border: number;
  shadow: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  overlay?: React.ReactNode;
  children?: React.ReactNode;
}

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
