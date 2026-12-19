import React from 'react';
import { Modal, View, StyleSheet } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import type { AppTheme } from '../../theme/tokens.ts';
import { useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { modalAnimation } from '../../features/device/motion.ts';
import { ModalHeader } from './ModalHeader.tsx';

export interface KawalDialogProps {
  visible: boolean;
  onClose: () => void;
  /** Judul + tombol tutup. Hilangkan bila isi membawa header sendiri (mis. alert). */
  title?: string;
  closeLabel?: string;
  /** Tutup saat scrim ditekan (default true). */
  dismissOnScrim?: boolean;
  children: React.ReactNode;
}

/**
 * Dialog tengah untuk isi singkat dan sekali pilih (konfirmasi, pilih tanggal, pilih waktu).
 * Lebar tunggal, tanpa drag handle. Untuk isi panjang pakai KawalSheet.
 */
export const KawalDialog: React.FC<KawalDialogProps> = ({
  visible,
  onClose,
  title,
  closeLabel,
  dismissOnScrim = true,
  children,
}) => {
  const styles = useThemedStyles(createStyles);
  return (
  <Modal
    visible={visible}
    transparent
    animationType={modalAnimation('fade')}
    onRequestClose={onClose}
    statusBarTranslucent
  >
    <View style={styles.overlay}>
      <Pressable
        silent
        style={StyleSheet.absoluteFill}
        onPress={dismissOnScrim ? onClose : undefined}
        accessibilityLabel={closeLabel}
      />
      <View style={styles.card}>
        {title !== undefined && closeLabel !== undefined && (
          <ModalHeader title={title} onClose={onClose} closeLabel={closeLabel} />
        )}
        {children}
      </View>
    </View>
  </Modal>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: THEME.overlay.ink(THEME.modal.scrim),
    alignItems: 'center',
    justifyContent: 'center',
    padding: THEME.modal.dialogMargin,
  },
  card: {
    width: '100%',
    maxWidth: THEME.modal.dialogWidth,
    backgroundColor: THEME.colors.paper,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.modal.dialogRadius,
    padding: THEME.modal.dialogPadding,
    gap: THEME.modal.dialogGap,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    boxShadow: THEME.shadows.card.boxShadow,
  },
});
