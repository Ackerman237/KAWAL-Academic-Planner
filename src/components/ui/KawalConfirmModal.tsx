import React from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, StyleSheet } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { AlertTriangle, Info, Check } from 'lucide-react-native';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { isTactileEnabled } from '../../features/device/motion.ts';
import { playSound } from '../../features/sound/soundEngine.ts';
import { KawalDialog } from './KawalDialog.tsx';
import { ModalActions } from './ModalActions.tsx';

export interface KawalConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  /** Tipe visual & semantik: 'warning' (default kuning), 'danger' (merah), 'info' (biru), 'success' (hijau mint) */
  variant?: 'warning' | 'danger' | 'info' | 'success';
  /** Tombol sekunder (misal 'Lanjut mengisi', 'Tutup', 'Batal'). Jika dihilangkan/undefined, modal berfungsi sebagai single-button alert. */
  cancelLabel?: string;
  /** Tombol primer / aksi (misal 'Hapus', 'Batalkan', 'Mengerti', '+ Tambah Mata Kuliah'). */
  confirmLabel?: string;
  /** Handler saat tombol sekunder atau backdrop ditekan. */
  onCancel: () => void;
  /** Handler saat tombol primer ditekan. Jika kosong pada single-button alert, akan memanggil onCancel. */
  onConfirm?: () => void;
  /** Ikon kustom opsional untuk menggantikan ikon default varian. */
  icon?: React.ReactNode;
}

/**
 * Dialog konfirmasi dan notifikasi Neo-Brutalist universal KAWAL.
 * Menghilangkan native Alert.alert dan mencegah transisi navigasi bermasalah di Android.
 */
export const KawalConfirmModal: React.FC<KawalConfirmModalProps> = ({
  visible,
  title,
  message,
  variant = 'warning',
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  icon,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  // Suara peringatan saat dialog berisiko (hapus/peringatan) muncul.
  React.useEffect(() => {
    if (visible && (variant === 'danger' || variant === 'warning')) playSound('warn');
  }, [visible, variant]);
  const isSingleButton = cancelLabel === undefined;
  const resolvedConfirmLabel = confirmLabel ?? (isSingleButton ? t('pickers.understood') : t('pickers.continue'));

  const renderIcon = () => {
    if (icon) return icon;
    switch (variant) {
      case 'danger':
        return <AlertTriangle size={24} color={THEME.colors.onCoral} strokeWidth={2.5} />;
      case 'info':
        return <Info size={24} color={THEME.colors.ink} strokeWidth={2.5} />;
      case 'success':
        return <Check size={24} color={THEME.colors.onMint} strokeWidth={3} />;
      case 'warning':
      default:
        return <AlertTriangle size={24} color={THEME.colors.onPrimary} strokeWidth={2.5} />;
    }
  };

  const getBadgeStyle = () => {
    switch (variant) {
      case 'danger':
        return styles.badgeDanger;
      case 'info':
        return styles.badgeInfo;
      case 'success':
        return styles.badgeSuccess;
      case 'warning':
      default:
        return styles.badgeWarning;
    }
  };

  const getConfirmButtonStyle = () => {
    switch (variant) {
      case 'danger':
        return styles.buttonDanger;
      case 'info':
      case 'success':
      case 'warning':
      default:
        return styles.buttonPrimary;
    }
  };

  const getConfirmTextStyle = () => {
    switch (variant) {
      case 'danger':
        return styles.buttonDangerText;
      case 'info':
      case 'success':
      case 'warning':
      default:
        return styles.buttonPrimaryText;
    }
  };

  return (
    <KawalDialog visible={visible} onClose={onCancel} dismissOnScrim={false}>
          <View style={styles.headerRow}>
            <View style={[styles.alertIconBadge, getBadgeStyle()]}>
              {renderIcon()}
            </View>
            <Text style={styles.title}>{title}</Text>
          </View>
          <Text style={styles.message}>{message}</Text>

          <ModalActions>
            {!isSingleButton && (
              <Pressable
                style={({ pressed }) => [
                  styles.button,
                  styles.buttonCancel,
                  pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                onPress={onCancel}
                accessibilityRole="button"
                accessibilityLabel={cancelLabel}
              >
                <Text style={styles.buttonCancelText}>{cancelLabel}</Text>
              </Pressable>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.button,
                isSingleButton ? styles.buttonFullWidth : null,
                getConfirmButtonStyle(),
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => {
                if (onConfirm) {
                  onConfirm();
                } else {
                  onCancel();
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={resolvedConfirmLabel}
            >
              <Text style={[styles.buttonBaseText, getConfirmTextStyle()]}>
                {resolvedConfirmLabel}
              </Text>
            </Pressable>
          </ModalActions>
    </KawalDialog>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  alertIconBadge: {
    width: 44,
    height: 54,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeWarning: {
    backgroundColor: THEME.colors.primary,
  },
  badgeDanger: {
    backgroundColor: THEME.colors.coral,
  },
  badgeInfo: {
    backgroundColor: THEME.colors.periwinkle,
  },
  badgeSuccess: {
    backgroundColor: THEME.colors.mint,
  },
  title: {
    flex: 1,
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 20,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  message: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 16,
    color: THEME.colors.mutedStrong,
    lineHeight: 23,
  },
  button: {
    flex: 1,
    height: 44,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.input,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
    paddingHorizontal: 8,
  },
  buttonFullWidth: {
    width: '100%',
  },
  buttonCancel: {
    backgroundColor: THEME.colors.surface,
  },
  buttonPrimary: {
    backgroundColor: THEME.colors.primary,
  },
  buttonDanger: {
    backgroundColor: THEME.colors.coral,
  },
  buttonBaseText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 15,
    fontWeight: '800',
  },
  buttonCancelText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  buttonPrimaryText: {
    color: THEME.colors.onPrimary,
  },
  buttonDangerText: {
    color: THEME.colors.onCoral,
  },
});
