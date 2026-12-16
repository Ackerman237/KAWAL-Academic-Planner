import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { X, Check, Utensils } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { modalAnimation } from '../../../features/device/motion.ts';
import {
  getBreakSettings,
  setBreakSettings,
  type BreakSettings,
} from '../../../data/repositories/breakSettingsRepo.ts';

export interface BreakConfigModalProps {
  visible: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

const PRESET_LABELS = [
  'Jeda Istirahat Siang',
  'Istirahat & Ishoma',
  'Istirahat Makan Siang',
];

export const BreakConfigModal: React.FC<BreakConfigModalProps> = ({
  visible,
  onClose,
  onUpdated,
}) => {
  const [settings, setSettingsState] = useState<BreakSettings>(() => getBreakSettings());
  const [customLabel, setCustomLabel] = useState(
    PRESET_LABELS.includes(settings.label) ? '' : settings.label
  );

  const handleToggle = () => {
    setSettingsState((prev) => ({ ...prev, enabled: !prev.enabled }));
  };

  const handleSelectLabel = (lbl: string) => {
    setSettingsState((prev) => ({ ...prev, label: lbl }));
    setCustomLabel('');
  };

  const handleSave = () => {
    const finalLabel = customLabel.trim() || settings.label;
    const toSave: BreakSettings = {
      ...settings,
      label: finalLabel,
    };
    setBreakSettings(toSave);
    onUpdated();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={modalAnimation('fade')}
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.card}>
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerTitleRow}>
                  <Utensils size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.headerTitle}>Pengaturan Jeda Istirahat</Text>
                </View>
                <Pressable
                  style={styles.closeBtn}
                  onPress={onClose}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup dialog"
                >
                  <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>

              <Text style={styles.description}>
                Atur jadwal dan penamaan jeda istirahat pada timeline agenda harianmu agar jadwal kuliah tidak menumpuk waktu makan siang.
              </Text>

              {/* Toggle Aktif */}
              <Pressable
                style={styles.toggleRow}
                onPress={handleToggle}
                accessibilityRole="switch"
                accessibilityState={{ checked: settings.enabled }}
              >
                <View style={[styles.checkbox, settings.enabled && styles.checkboxActive]}>
                  {settings.enabled && <Check size={12} color={THEME.colors.ink} strokeWidth={3} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.toggleLabel}>Tampilkan banner istirahat di timeline</Text>
                  <Text style={styles.toggleSublabel}>Muncul di jam 12:00 (Jumat: 11:30)</Text>
                </View>
              </Pressable>

              {/* Pilihan Label Universal */}
              <Text style={styles.sectionHeader}>PENAMAAN LABEL</Text>
              <View style={styles.labelChoices}>
                {PRESET_LABELS.map((lbl) => {
                  const isSelected = settings.label === lbl && !customLabel;
                  return (
                    <Pressable
                      key={lbl}
                      style={[styles.labelChip, isSelected && styles.labelChipSelected]}
                      onPress={() => handleSelectLabel(lbl)}
                    >
                      <Text style={[styles.labelChipText, isSelected && styles.labelChipTextSelected]}>
                        {lbl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Custom Label Input */}
              <TextInput
                style={styles.customInput}
                placeholder="Atau ketik penamaan kustom..."
                placeholderTextColor={THEME.colors.mutedFaint}
                value={customLabel}
                onChangeText={(text) => {
                  setCustomLabel(text);
                  if (text) {
                    setSettingsState((prev) => ({ ...prev, label: text }));
                  }
                }}
              />

              {/* Actions */}
              <View style={styles.actionsRow}>
                <Pressable style={styles.cancelBtn} onPress={onClose}>
                  <Text style={styles.cancelBtnText}>Batal</Text>
                </Pressable>
                <Pressable style={styles.saveBtn} onPress={handleSave}>
                  <Text style={styles.saveBtnText}>Simpan Pengaturan</Text>
                </Pressable>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: THEME.colors.surface,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    padding: THEME.spacing.lg,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    boxShadow: THEME.shadows.button.boxShadow,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 16,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  closeBtn: {
    padding: 4,
    borderRadius: 4,
    backgroundColor: THEME.colors.surfacePure,
    borderWidth: 1,
    borderColor: THEME.colors.line,
  },
  description: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.colors.ink,
    opacity: 0.75,
    marginBottom: 14,
    lineHeight: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: THEME.colors.paper,
    padding: 10,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    marginBottom: 14,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: THEME.colors.primary,
  },
  toggleLabel: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  toggleSublabel: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    color: THEME.colors.ink,
    opacity: 0.65,
  },
  sectionHeader: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.mutedStrong,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  labelChoices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  labelChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
  },
  labelChipSelected: {
    backgroundColor: THEME.colors.primary,
  },
  labelChipText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  labelChipTextSelected: {
    fontWeight: '800',
  },
  customInput: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.colors.ink,
    backgroundColor: THEME.colors.surfacePure,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surfacePure,
  },
  cancelBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 1,
    boxShadow: THEME.shadows.badge.boxShadow,
  },
  saveBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
});
