import React from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '../KawalPressable.tsx';
import { modalAnimation } from '../../../features/device/motion.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export interface AppDialogProps {
  visible: boolean;
  onClose: () => void;
  closeLabel: string;
  title: string;
  message?: string;
  dismissOnScrim?: boolean;
  /** Tombol aksi, ditumpuk ke bawah (`AppButton` ukuran `md`). */
  children: React.ReactNode;
}

export const AppDialog: React.FC<AppDialogProps> = ({
  visible,
  onClose,
  closeLabel,
  title,
  message,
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
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          {message !== undefined && <Text style={styles.message}>{message}</Text>}
          {children}
        </View>
      </View>
    </Modal>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: kawal.size.dialogMargin,
    backgroundColor: kawal.scrim,
  },
  card: {
    width: '100%',
    maxWidth: kawal.size.dialogMaxWidth,
    backgroundColor: kawal.colors.surface,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
    borderRadius: kawal.radius.lg,
    padding: 22,
    gap: 10,
  },
  title: { ...kawal.text.sectionTitle, color: kawal.colors.text },
  message: { ...kawal.text.bodyMedium, color: kawal.colors.textMuted },
});
