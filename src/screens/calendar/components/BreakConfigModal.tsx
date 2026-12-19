import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { Check, Utensils, Clock } from 'lucide-react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { KawalSheet } from '../../../components/ui/KawalSheet.tsx';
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
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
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
    <KawalSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('session.closeA11y')}
      headerLeft={
        <View style={styles.headerTitleRow}>
          <Utensils size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.headerTitle}>{t('breakCfg.title')}</Text>
        </View>
      }
      footer={
        <View style={styles.actionsRow}>
          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelBtnText}>{t('actions.cancel')}</Text>
          </Pressable>
          <Pressable style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>{t('breakCfg.save')}</Text>
          </Pressable>
        </View>
      }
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
                    {settings.enabled && <Check size={12} color={THEME.colors.onPrimary} strokeWidth={3} />}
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
                        <Check size={12} color={THEME.colors.onPrimary} strokeWidth={3} />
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
      <KawalTimePickerModal
        visible={activeTimeField !== null}
        value={activeTimeField ? settings[activeTimeField] : settings.startMin}
        onChange={handleTimeChange}
        onClose={() => setActiveTimeField(null)}
      />
    </KawalSheet>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontFamily: THEME.typography.fonts.headline,
    ...THEME.typography.sizes.titleMd,
    fontWeight: '800',
    color: THEME.colors.ink,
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
    color: THEME.colors.onPrimary,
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
    color: THEME.colors.coralInk,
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
