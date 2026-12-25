import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppCardProps {
  children: React.ReactNode;
  /** `row`: baris daftar (radius 20, isi 14). `block`: kartu isi (radius 24, isi 18). */
  shape?: 'row' | 'block';
  highlighted?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  shape = 'row',
  highlighted = false,
  onPress,
  onLongPress,
  style,
}) => {
  const styles = useThemedStyles(createStyles);
  const cardStyle = [styles.base, styles[shape], highlighted ? styles.highlighted : styles.plain, style];
  if (!onPress && !onLongPress) return <View style={cardStyle}>{children}</View>;
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} accessibilityRole="button" style={cardStyle}>
      {children}
    </Pressable>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  base: { gap: 14 },
  row: { borderRadius: kawal.radius.md, padding: 14 },
  block: { borderRadius: kawal.radius.card, padding: 18 },
  plain: {
    backgroundColor: kawal.colors.surface,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
  },
  highlighted: {
    backgroundColor: kawal.colors.primarySoft,
    borderWidth: kawal.border.strong,
    borderColor: kawal.colors.primary,
  },
});
