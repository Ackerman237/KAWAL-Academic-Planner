import React from 'react';
import { Text, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../search.styles.ts';

export interface ResultRow {
  key: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  icon?: LucideIcon;
  danger?: boolean;
}

export function SectionLabel({ children }: { children: string }) {
  const styles = useThemedStyles(createStyles);
  return <Text style={styles.sectionLabel} accessibilityRole="header">{children}</Text>;
}

/** Satu kartu berisi beberapa baris; baris berikon memakai panah dan pemisah menjorok. */
export function ResultGroup({ label, rows }: { label: string; rows: ResultRow[] }) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, search } = theme.kawal;
  if (rows.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionLabel>{label}</SectionLabel>
      <View style={styles.group}>
        {rows.map((row, index) => {
          const Icon = row.icon;
          return (
            <View key={row.key}>
              {index > 0 && <View style={[styles.divider, Icon && styles.dividerInset]} />}
              <Pressable style={styles.row} onPress={row.onPress} accessibilityRole="button">
                {Icon && (
                  <View style={styles.rowTile}>
                    <Icon size={search.rowIcon} color={colors.primary} strokeWidth={2} />
                  </View>
                )}
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle} numberOfLines={1}>{row.title}</Text>
                  <Text style={[styles.rowSubtitle, row.danger && styles.danger]} numberOfLines={1}>{row.subtitle}</Text>
                </View>
                {Icon && <ChevronRight size={search.chevron} color={colors.textMuted} strokeWidth={2} />}
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export interface CourseTile {
  key: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
}

export function CourseTiles({ label, tiles }: { label: string; tiles: CourseTile[] }) {
  const styles = useThemedStyles(createStyles);
  if (tiles.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionLabel>{label}</SectionLabel>
      <View style={styles.tiles}>
        {tiles.map((tile) => (
          <Pressable
            key={tile.key}
            style={[styles.tile, !tile.subtitle && styles.tileBare]}
            onPress={tile.onPress}
            accessibilityRole="button"
          >
            <Text style={styles.tileTitle} numberOfLines={2}>{tile.title}</Text>
            {tile.subtitle && <Text style={styles.tileSubtitle}>{tile.subtitle}</Text>}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Keterangan apa saja yang bisa dicari; hanya petunjuk, tidak bisa diketuk. */
export function SearchHints({ label, hints }: { label: string; hints: { label: string; icon: LucideIcon }[] }) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, search } = theme.kawal;
  return (
    <View style={styles.hintBlock}>
      <Text style={styles.hintLabel}>{label}</Text>
      <View style={styles.hints}>
        {hints.map(({ label: hint, icon: Icon }) => (
          <View key={hint} style={styles.hint}>
            <Icon size={search.hintIcon} color={colors.text} strokeWidth={2} />
            <Text style={styles.hintText}>{hint}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
