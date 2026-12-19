import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { PressableCard } from './Card.tsx';

export interface OptionCardProps {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  selected: boolean;
  onPress: () => void;
}

/** Kartu pilihan bergaya radio untuk halaman pengaturan. */
export const OptionCard: React.FC<OptionCardProps> = ({
  title,
  subtitle,
  icon,
  selected,
  onPress,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
  <PressableCard
    backgroundColor={selected ? THEME.colors.tintYellow : THEME.colors.surfacePure}
    onPress={onPress}
    accessibilityRole="radio"
    accessibilityLabel={title}
    style={styles.card}
  >
    <View style={styles.row}>
      <View style={styles.left}>
        <View style={styles.iconBox}>{icon}</View>
        <View style={styles.textGroup}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
      <View style={styles.radioOuter}>{selected && <View style={styles.radioInner} />}</View>
    </View>
  </PressableCard>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  card: {
    padding: THEME.spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: THEME.shapes.radius.micro,
    backgroundColor: THEME.colors.surfaceAlt,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textGroup: {
    flex: 1,
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    lineHeight: 22,
    color: THEME.colors.ink,
  },
  subtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: THEME.colors.stoneDeep,
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: THEME.spacing.md,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: THEME.colors.ink,
  },
});
