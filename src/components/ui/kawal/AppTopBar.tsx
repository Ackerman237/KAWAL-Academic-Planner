import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppTopBarProps {
  title: string;
  onBack: () => void;
  backLabel: string;
  /** `page`: judul besar di kiri. `form`: judul di tengah dengan aksi teks di kanan. */
  variant?: 'page' | 'form';
  actionLabel?: string;
  onAction?: () => void;
  /** Tombol ikon di kanan, sebagai ganti aksi teks. */
  right?: React.ReactNode;
}

export const AppTopBar: React.FC<AppTopBarProps> = ({
  title,
  onBack,
  backLabel,
  variant = 'page',
  actionLabel,
  onAction,
  right,
}) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const form = variant === 'form';
  return (
    <View style={[styles.bar, form ? styles.formBar : styles.pageBar]}>
      {form && (
        <Text style={styles.formTitle} numberOfLines={1}>
          {title}
        </Text>
      )}
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        style={form ? styles.formBack : styles.pageBack}
      >
        <ArrowLeft size={form ? 22 : 24} color={theme.kawal.colors.text} />
      </Pressable>
      {!form && (
        <Text style={styles.pageTitle} numberOfLines={1}>
          {title}
        </Text>
      )}
      {actionLabel !== undefined && onAction !== undefined && (
        <Pressable onPress={onAction} accessibilityRole="button" style={styles.actionSlot}>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      )}
      {right !== undefined && <View style={styles.actionSlot}>{right}</View>}
    </View>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  bar: { height: kawal.size.touch, flexDirection: 'row', alignItems: 'center' },
  pageBar: { gap: kawal.space.s4 },
  formBar: { justifyContent: 'space-between' },
  pageBack: {
    width: kawal.size.touch,
    height: kawal.size.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formBack: { width: kawal.size.touch, height: kawal.size.touch, justifyContent: 'center' },
  pageTitle: { ...kawal.text.barTitle, color: kawal.colors.text, flexShrink: 1 },
  formTitle: {
    ...kawal.text.formBarTitle,
    color: kawal.colors.text,
    position: 'absolute',
    left: kawal.size.touch,
    right: kawal.size.touch,
    textAlign: 'center',
  },
  actionSlot: { height: kawal.size.touch, justifyContent: 'center', marginLeft: 'auto' },
  action: { ...kawal.text.buttonSmall, color: kawal.colors.textMuted },
});
