import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { type AppTheme, type CourseColorKey } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';

export type BadgeColorVariant =
  | 'yellow'
  | 'coral'
  | 'mint'
  | 'white'
  | CourseColorKey;

export interface BadgeProps {
  label: string;
  variant?: BadgeColorVariant;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  size?: 'sm' | 'md';
}

/**
 * Badge & Tag Neo-Brutalist.
 * Master Plan §10.3 & §10.4: Label kategori mata kuliah dan status fungsional.
 * Border 2px solid Ink dengan bayangan mikro 1x1.
 */
export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'white',
  style,
  textStyle,
  size = 'sm',
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const getBackgroundColor = (): string => {
    switch (variant) {
      case 'yellow':
        return THEME.colors.primary;
      case 'coral':
        return THEME.colors.coral;
      case 'mint':
        return THEME.colors.mint;
      case 'white':
        return THEME.colors.surfacePure;
      default:
        // Course color variants
        return THEME.colors.course[variant] ?? THEME.colors.surfacePure;
    }
  };

  const getTextColor = (): string => {
    switch (variant) {
      case 'yellow':
        return THEME.colors.onPrimary;
      case 'coral':
        return THEME.colors.onCoral;
      case 'mint':
        return THEME.colors.onMint;
      default:
        return THEME.colors.ink;
    }
  };

  return (
    <View style={styles.container}>
      {/* 1px Hard Shadow Layer */}
      <View style={[styles.shadowLayer, { borderRadius: THEME.shapes.radius.badge }]} />
      {/* Badge Surface */}
      <View
        style={[
          styles.badgeSurface,
          size === 'sm' ? styles.sizeSm : styles.sizeMd,
          {
            backgroundColor: getBackgroundColor(),
            borderRadius: THEME.shapes.radius.badge,
          },
          style,
        ]}
      >
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[
            styles.labelBase,
            size === 'sm' ? styles.labelSm : styles.labelMd,
            { color: getTextColor() },
            textStyle,
          ]}
        >
          {label}
        </Text>
      </View>
    </View>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  container: {
    position: 'relative',
    alignSelf: 'flex-start',
    marginRight: THEME.shadows.badge.width,
    marginBottom: THEME.shadows.badge.height,
  },
  shadowLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: THEME.colors.shadow,
    top: THEME.shadows.badge.height,
    left: THEME.shadows.badge.width,
  },
  badgeSurface: {
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sizeSm: {
    paddingHorizontal: THEME.spacing.sm,
    paddingVertical: 2,
  },
  sizeMd: {
    paddingHorizontal: THEME.spacing.md,
    paddingVertical: THEME.spacing.xs,
  },
  labelBase: {
    color: THEME.colors.ink,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  labelSm: {
    fontSize: THEME.typography.sizes.labelSm.fontSize,
    lineHeight: THEME.typography.sizes.labelSm.lineHeight,
  },
  labelMd: {
    fontSize: THEME.typography.sizes.labelMd.fontSize,
    lineHeight: THEME.typography.sizes.labelMd.lineHeight,
  },
});
