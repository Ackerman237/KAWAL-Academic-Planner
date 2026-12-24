import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppMenuRowProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onPress: () => void;
  /** Titik merah di samping judul (ada pembaruan). */
  dot?: boolean;
  /** Baris di dalam kartu kelompok: tanpa bingkai sendiri. */
  grouped?: boolean;
}

/** Baris menu Pengaturan (31:1352). */
export const AppMenuRow: React.FC<AppMenuRowProps> = ({ icon: Icon, title, subtitle, onPress, dot, grouped }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, settings } = theme.kawal;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={[styles.row, grouped && styles.grouped]}>
      <View style={styles.tile}>
        <Icon size={settings.tileIcon} color={colors.primary} strokeWidth={2} />
      </View>
      <View style={styles.texts}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {dot && <View style={styles.dot} />}
        </View>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={settings.chevron} color={colors.textMuted} strokeWidth={2.2} />
    </Pressable>
  );
};

const createStyles = ({ kawal }: AppTheme) => {
  const { colors, radius, border, settings, text } = kawal;
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: settings.rowGap,
      padding: settings.rowPadding,
      borderRadius: radius.md,
      borderWidth: border.thin,
      borderColor: colors.line,
      backgroundColor: colors.surface,
    },
    grouped: { borderWidth: 0, borderRadius: 0 },
    tile: {
      width: settings.tile,
      height: settings.tile,
      borderRadius: radius.tile,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoft,
    },
    texts: { flex: 1, gap: settings.textGap },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: settings.dotGap },
    title: { ...text.itemTitle, color: colors.text, flexShrink: 1 },
    subtitle: { ...text.bodySmall, color: colors.textMuted },
    dot: {
      width: settings.dot,
      height: settings.dot,
      borderRadius: radius.pill,
      backgroundColor: colors.danger,
    },
  });
};
