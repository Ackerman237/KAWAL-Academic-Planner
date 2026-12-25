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
  /** Ikon di ubin lembut di atas judul (dialog Cadangan, 26:12329). */
  icon?: React.ReactNode;
  /** Gambar besar di tengah, sebagai ganti ubin ikon. */
  art?: React.ReactNode;
  tone?: 'primary' | 'danger' | 'warning' | 'success';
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
  icon,
  art,
  tone = 'primary',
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
        <View style={[styles.card, icon !== undefined && styles.iconCard]}>
          {icon !== undefined && (
            <View style={[styles.tile, tone === 'danger' && styles.tileDanger, tone === 'warning' && styles.tileWarning, tone === 'success' && styles.tileSuccess]}>{icon}</View>
          )}
          {art}
          <Text style={[styles.title, art !== undefined && styles.centered, icon !== undefined && styles.iconTitle]} accessibilityRole="header">{title}</Text>
          {message !== undefined && (
            <Text style={[styles.message, art !== undefined && styles.centered, icon !== undefined && styles.iconMessage]}>{message}</Text>
          )}
          {icon !== undefined ? <View style={styles.actions}>{children}</View> : children}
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
  centered: { textAlign: 'center' },
  title: { ...kawal.text.sectionTitle, color: kawal.colors.text },
  message: { ...kawal.text.bodyMedium, color: kawal.colors.textMuted },
  iconCard: { padding: kawal.backup.dialogPadding, gap: 0, ...kawal.shadows.dialog },
  tile: {
    width: kawal.backup.dialogTile,
    height: kawal.backup.dialogTile,
    borderRadius: kawal.backup.dialogTileRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kawal.colors.primarySoft,
  },
  tileDanger: { backgroundColor: kawal.colors.dangerSoft },
  tileWarning: { backgroundColor: kawal.colors.warningSoft },
  tileSuccess: { backgroundColor: kawal.colors.successSoft },
  iconTitle: { ...kawal.text.sheetTitle, marginTop: kawal.backup.dialogTitleTop },
  iconMessage: { ...kawal.text.emptyBody, marginTop: kawal.backup.dialogMessageTop },
  actions: { marginTop: kawal.backup.dialogActionsTop, gap: kawal.backup.dialogActionsGap },
});
