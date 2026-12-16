import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { X, Check, Utensils, Clock } from 'lucide-react-native';
import { THEME } from '../../../theme/tokens.ts';
import { modalAnimation } from '../../../features/device/motion.ts';
import { formatMinutesToTime } from '../../../domain/time.ts';
import { BREAK_PRESETS, isBreakPreset } from '../../../domain/breakLabels.ts';
import { KawalTimePickerModal } from '../../../components/ui/KawalTimePickerModal.tsx';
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

type TimePickerField = 'startMin' | 'endMin' | 'fridayStartMin' | 'fridayEndMin';

export const BreakConfigModal: React.FC<BreakConfigModalProps> = ({
  visible,
  onClose,
  onUpdated,
}) => {
  const { t } = useTranslation();
  const [settings, setSettingsState] = useState<BreakSettings>(() => getBreakSettings());
  const [customLabel, setCustomLabel] = useState(
    isBreakPreset(settings.label) ? '' : settings.label
  );
  const [activeTimeField, setActiveTimeField] = useState<TimePickerField | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    const latest = getBreakSettings();
    setSettingsState(latest);
    setCustomLabel(isBreakPreset(latest.label) ? '' : latest.label);
    setErrorMsg(null);
    setActiveTimeField(null);
  }, [visible]);

  const handleToggle = () => {
    setSettingsState((prev) => ({ ...prev, enabled: !prev.enabled }));
  };

  const handleToggleFridaySpecial = () => {
    setSettingsState((prev) => ({
      ...prev,
      fridaySpecialEnabled: !prev.fridaySpecialEnabled,
    }));
    setErrorMsg(null);
  };

  const handleSelectLabel = (lbl: string) => {
    setSettingsState((prev) => ({ ...prev, label: lbl }));
    setCustomLabel('');
  };

  const handleTimeChange = (minutes: number) => {
    if (!activeTimeField) return;
    setSettingsState((prev) => ({ ...prev, [activeTimeField]: minutes }));
    setErrorMsg(null);
  };

  const handleSave = () => {
    if (settings.enabled && settings.endMin <= settings.startMin) {
      setErrorMsg(t('breakCfg.errRegular'));
      return;
    }
    if (
      settings.enabled &&
      settings.fridaySpecialEnabled &&
      settings.fridayEndMin <= settings.fridayStartMin
    ) {
      setErrorMsg(t('breakCfg.errFriday'));
      return;
    }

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
                  <Text style={styles.headerTitle}>{t('breakCfg.title')}</Text>
                </View>
                <Pressable
                  style={styles.closeBtn}
                  onPress={onClose}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('session.closeA11y')}
                >
                  <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={styles.bodyScroll}
              >
                <Text style={styles.description}>
                  {t('breakCfg.desc')}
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
                    <Text style={styles.toggleLabel}>{t('breakCfg.toggleLabel')}</Text>
                    <Text style={styles.toggleSublabel}>
                      {settings.enabled
                        ? t('breakCfg.activeSub', {
                            start: formatMinutesToTime(settings.startMin),
                            end: formatMinutesToTime(settings.endMin),
                          })
                        : t('breakCfg.inactiveSub')}
                    </Text>
                  </View>
                </Pressable>

                {/* Jam Istirahat Reguler */}
                <Text style={styles.sectionHeader}>{t('breakCfg.regularHeader')}</Text>
                <View style={[styles.timePairRow, !settings.enabled && styles.sectionDisabled]}>
                  <Pressable
                    style={styles.timePickerBtn}
                    disabled={!settings.enabled}
                    onPress={() => setActiveTimeField('startMin')}
                    accessibilityRole="button"
                    accessibilityLabel={t('breakCfg.startA11y')}
                  >
                    <Text style={styles.timePickerCaption}>{t('breakCfg.start')}</Text>
                    <View style={styles.timeValueRow}>
                      <Clock size={13} color={THEME.colors.ink} strokeWidth={2.5} />
                      <Text style={styles.timePickerValue}>
                        {formatMinutesToTime(settings.startMin)}
                      </Text>
                    </View>
                  </Pressable>
                  <Text style={styles.timeSeparator}>—</Text>
                  <Pressable
                    style={styles.timePickerBtn}
                    disabled={!settings.enabled}
                    onPress={() => setActiveTimeField('endMin')}
                    accessibilityRole="button"
                    accessibilityLabel={t('breakCfg.endA11y')}
                  >
                    <Text style={styles.timePickerCaption}>{t('breakCfg.end')}</Text>
                    <View style={styles.timeValueRow}>
                      <Clock size={13} color={THEME.colors.ink} strokeWidth={2.5} />
                      <Text style={styles.timePickerValue}>
                        {formatMinutesToTime(settings.endMin)}
                      </Text>
                    </View>
                  </Pressable>
                </View>

                {/* Jadwal Khusus Hari Jumat */}
                <Text style={styles.sectionHeader}>{t('breakCfg.fridayHeader')}</Text>
                <View style={!settings.enabled && styles.sectionDisabled}>
                  <Pressable
                    style={styles.toggleRowCompact}
                    disabled={!settings.enabled}
                    onPress={handleToggleFridaySpecial}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: settings.fridaySpecialEnabled }}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        settings.fridaySpecialEnabled && styles.checkboxActive,
                      ]}
                    >
                      {settings.fridaySpecialEnabled && (
                        <Check size={12} color={THEME.colors.ink} strokeWidth={3} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.toggleLabel}>{t('breakCfg.fridayToggle')}</Text>
                      <Text style={styles.toggleSublabel}>{t('breakCfg.fridaySub')}</Text>
                    </View>
                  </Pressable>

                  {settings.fridaySpecialEnabled && (
                    <View style={styles.timePairRow}>
                      <Pressable
                        style={styles.timePickerBtn}
                        disabled={!settings.enabled}
                        onPress={() => setActiveTimeField('fridayStartMin')}
                        accessibilityRole="button"
                        accessibilityLabel={t('breakCfg.fridayStartA11y')}
                      >
                        <Text style={styles.timePickerCaption}>{t('breakCfg.fridayStart')}</Text>
                        <View style={styles.timeValueRow}>
                          <Clock size={13} color={THEME.colors.ink} strokeWidth={2.5} />
                          <Text style={styles.timePickerValue}>
                            {formatMinutesToTime(settings.fridayStartMin)}
                          </Text>
                        </View>
                      </Pressable>
                      <Text style={styles.timeSeparator}>—</Text>
                      <Pressable
                        style={styles.timePickerBtn}
                        disabled={!settings.enabled}
                        onPress={() => setActiveTimeField('fridayEndMin')}
                        accessibilityRole="button"
                        accessibilityLabel={t('breakCfg.fridayEndA11y')}
                      >
                        <Text style={styles.timePickerCaption}>{t('breakCfg.fridayEnd')}</Text>
                        <View style={styles.timeValueRow}>
                          <Clock size={13} color={THEME.colors.ink} strokeWidth={2.5} />
                          <Text style={styles.timePickerValue}>
                            {formatMinutesToTime(settings.fridayEndMin)}
                          </Text>
                        </View>
                      </Pressable>
                    </View>
                  )}
                </View>

                {/* Pilihan Label Universal */}
                <Text style={styles.sectionHeader}>{t('breakCfg.labelHeader')}</Text>
                <View style={styles.labelChoices}>
                  {BREAK_PRESETS.map(({ stored: lbl, key }) => {
                    const isSelected = settings.label === lbl && !customLabel;
                    return (
                      <Pressable
                        key={lbl}
                        style={[styles.labelChip, isSelected && styles.labelChipSelected]}
                        onPress={() => handleSelectLabel(lbl)}
                      >
                        <Text style={[styles.labelChipText, isSelected && styles.labelChipTextSelected]}>
                          {t(key)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Custom Label Input */}
                <TextInput
                  style={styles.customInput}
                  placeholder={t('breakCfg.customPlaceholder')}
                  placeholderTextColor={THEME.colors.mutedFaint}
                  value={customLabel}
                  onChangeText={(text) => {
                    setCustomLabel(text);
                    if (text) {
                      setSettingsState((prev) => ({ ...prev, label: text }));
                    }
                  }}
                />

                {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}
              </ScrollView>

              {/* Actions */}
              <View style={styles.actionsRow}>
                <Pressable style={styles.cancelBtn} onPress={onClose}>
                  <Text style={styles.cancelBtnText}>{t('actions.cancel')}</Text>
                </Pressable>
                <Pressable style={styles.saveBtn} onPress={handleSave}>
                  <Text style={styles.saveBtnText}>{t('breakCfg.save')}</Text>
                </Pressable>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>

      <KawalTimePickerModal
        visible={activeTimeField !== null}
        value={activeTimeField ? settings[activeTimeField] : settings.startMin}
        onChange={handleTimeChange}
        onClose={() => setActiveTimeField(null)}
      />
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
    maxHeight: '86%',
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
    boxShadow: THEME.shadows.card.boxShadow,
  },
  bodyScroll: {
    flexGrow: 0,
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
  toggleRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: THEME.colors.paper,
    padding: 10,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    marginBottom: 8,
  },
  sectionDisabled: {
    opacity: 0.45,
  },
  timePairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  timePickerBtn: {
    flex: 1,
    backgroundColor: THEME.colors.surfacePure,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    boxShadow: THEME.shadows.badge.boxShadow,
  },
  timePickerCaption: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 10,
    color: THEME.colors.mutedStrong,
    marginBottom: 2,
  },
  timeValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  timePickerValue: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  timeSeparator: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.ink,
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
    marginBottom: 12,
  },
  errorText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11.5,
    fontWeight: '600',
    color: THEME.colors.coral,
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 4,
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
