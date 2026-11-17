import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import { THEME } from '../../theme/tokens.ts';

export interface KawalConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  /** Tombol aman (tetap di halaman), warna primer. */
  cancelLabel?: string;
  /** Tombol aksi destruktif (keluar / buang data). */
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Dialog konfirmasi Neo-Brutalist murni React Native.
 * Pengganti Alert.alert untuk path yang rawan "not attached to an Activity"
 * (dipanggil dari usePreventRemove / BackHandler saat transisi navigasi).
 */
export const KawalConfirmModal: React.FC<KawalConfirmModalProps> = ({
  visible,
  title,
  message,
  cancelLabel = 'Lanjut mengisi',
  confirmLabel = 'Batalkan',
  onCancel,
  onConfirm,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttonRow}>
            <Pressable
              style={({ pressed }) => [
                styles.button,
                styles.buttonCancel,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
            >
              <Text style={styles.buttonCancelText}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.button,
                styles.buttonConfirm,
                pressed && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={onConfirm}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
            >
              <Text style={styles.buttonConfirmText}>{confirmLabel}</Text>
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
    maxWidth: 340,
    backgroundColor: THEME.colors.surface,
    borderWidth: 2,
    borderColor: THEME.colors.ink,
    borderRadius: THEME.shapes.radius.card,
    padding: 20,
    gap: 14,
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  message: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    color: THEME.colors.mutedStrong,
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
    borderColor: THEME.colors.ink,
    borderRadius: THEME.shapes.radius.input,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.ink,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  buttonCancel: {
    backgroundColor: THEME.colors.primary,
  },
  buttonConfirm: {
    backgroundColor: THEME.colors.tintCoralSoft,
  },
  buttonCancelText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  buttonConfirmText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.coralInk,
  },
});
