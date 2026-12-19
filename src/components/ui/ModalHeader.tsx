import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { X } from 'lucide-react-native';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { isTactileEnabled } from '../../features/device/motion.ts';

export interface ModalHeaderProps {
  title?: string;
  /** Pengganti judul teks (mis. badge peringatan). */
  left?: React.ReactNode;
  onClose: () => void;
  closeLabel: string;
}

/** Header bersama KawalSheet & KawalDialog: judul di kiri, tombol tutup 32px di kanan. */
export const ModalHeader: React.FC<ModalHeaderProps> = ({ title, left, onClose, closeLabel }) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
  <View style={styles.row}>
    <View style={styles.left}>
      {left ?? (
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
      )}
    </View>
    <Pressable
      style={({ pressed }) => [
        styles.closeButton,
        pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
      ]}
      onPress={onClose}
      accessibilityRole="button"
      accessibilityLabel={closeLabel}
    >
      <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
    </Pressable>
  </View>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  left: {
    flex: 1,
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    ...THEME.typography.sizes.titleMd,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  closeButton: {
    width: THEME.modal.closeSize,
    height: THEME.modal.closeSize,
    borderRadius: THEME.shapes.radius.micro,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
});
