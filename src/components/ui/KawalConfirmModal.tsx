import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import { AlertTriangle, Info, Check, Trash2 } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { modalAnimation, isTactileEnabled } from '../../features/device/motion.ts';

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
  const { t } = useTranslation();
  const isSingleButton = cancelLabel === undefined;
  const resolvedConfirmLabel = confirmLabel ?? (isSingleButton ? t('pickers.understood') : t('pickers.continue'));

  const renderIcon = () => {
    if (icon) return icon;
    switch (variant) {
      case 'danger':
        return <AlertTriangle size={24} color={THEME.colors.surface} strokeWidth={2.5} />;
      case 'info':
        return <Info size={24} color={THEME.colors.ink} strokeWidth={2.5} />;
      case 'success':
        return <Check size={24} color={THEME.colors.ink} strokeWidth={3} />;
      case 'warning':
      default:
        return <AlertTriangle size={24} color={THEME.colors.ink} strokeWidth={2.5} />;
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
    <Modal
      visible={visible}
      transparent
      animationType={modalAnimation('fade')}
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View style={[styles.alertIconBadge, getBadgeStyle()]}>
              {renderIcon()}
            </View>
            <Text style={styles.title}>{title}</Text>
          </View>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttonRow}>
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
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: THEME.overlay.ink(0.55),
    alignItems: 'center',
    justifyContent: 'center',
    padding: THEME.spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: THEME.colors.paper,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    padding: 24,
    gap: 16,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    boxShadow: THEME.shadows.card.boxShadow,
  },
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
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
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
    color: THEME.colors.ink,
  },
  buttonDangerText: {
    color: THEME.colors.surface,
  },
});
